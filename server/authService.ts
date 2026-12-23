import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';
import nodemailer, { type Transporter } from 'nodemailer';

const FIREBASE_PROJECT_ID = 'aquiz26';
const ROOT_ADMIN_EMAIL = 'admin@agribank.com.vn';
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const OTP_MAX_ATTEMPTS = 5;
const RESET_SPAM_MAX_REQUESTS = 3;
const RESET_SPAM_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const SERVER_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_LENGTH = 30;
const EMAIL_NAME_MAX_LENGTH = 50;

const DATA_DIR = path.resolve(process.cwd(), '.aquiz-server-data');
const STORE_PATH = path.resolve(DATA_DIR, 'auth-store.json');

const RUNTIME_HMAC_SECRET =
  (process.env.AUTH_TOKEN_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const isProduction = process.env.NODE_ENV === 'production';

type OtpPurpose = 'activation' | 'reset';

interface OtpRecord {
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  expiresAt: number;
  sentAt: number;
  attempts: number;
}

interface PasswordOverrideRecord {
  salt: string;
  hash: string;
  updatedAt: string;
  updatedAtMs: number;
}

interface ActivationStateRecord {
  isActivated: boolean;
  activatedAt?: string;
  updatedAt: string;
}

interface ResetProofRecord {
  nonce: string;
  expiresAt: number;
}

interface AuthStoreData {
  otps: Record<string, OtpRecord>;
  passwordOverrides: Record<string, PasswordOverrideRecord>;
  activationStates: Record<string, ActivationStateRecord>;
  resetProofs: Record<string, ResetProofRecord>;
  resetRequestHistory: Record<string, number[]>;
}

const emptyStore = (): AuthStoreData => ({
  otps: {},
  passwordOverrides: {},
  activationStates: {},
  resetProofs: {},
  resetRequestHistory: {},
});

const loadStore = (): AuthStoreData => {
  try {
    if (!fs.existsSync(STORE_PATH)) return emptyStore();
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AuthStoreData>;
    return {
      otps: parsed.otps && typeof parsed.otps === 'object' ? parsed.otps : {},
      passwordOverrides:
        parsed.passwordOverrides && typeof parsed.passwordOverrides === 'object'
          ? parsed.passwordOverrides
          : {},
      activationStates:
        parsed.activationStates && typeof parsed.activationStates === 'object'
          ? parsed.activationStates
          : {},
      resetProofs:
        parsed.resetProofs && typeof parsed.resetProofs === 'object'
          ? parsed.resetProofs
          : {},
      resetRequestHistory:
        parsed.resetRequestHistory && typeof parsed.resetRequestHistory === 'object'
          ? parsed.resetRequestHistory
          : {},
    };
  } catch {
    return emptyStore();
  }
};

let storeCache: AuthStoreData = loadStore();

const persistStore = () => {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(storeCache), { mode: 0o600 });
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.warn('Could not persist auth store:', err);
  }
};

// Sliding-window rate limit per key
const rateBuckets = new Map<string, number[]>();

const checkRateLimit = (key: string, maxHits: number, windowMs: number): boolean => {
  const now = Date.now();
  const prev = rateBuckets.get(key) || [];
  const active = prev.filter((ts) => now - ts < windowMs);
  if (active.length >= maxHits) {
    rateBuckets.set(key, active);
    return false;
  }
  active.push(now);
  rateBuckets.set(key, active);
  return true;
};

const getClientIp = (req: Request): string => {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
};

export const normalizeAgribankEmail = (raw: unknown): string | null => {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed.length < 17 || trimmed.length > 160) return null;
  if (!/^[^\s@]+@agribank\.com\.vn$/.test(trimmed)) return null;
  const prefix = trimmed.slice(0, trimmed.indexOf('@'));
  if (prefix.length > EMAIL_NAME_MAX_LENGTH) return null;
  return trimmed;
};

const isSixDigitCode = (raw: unknown): raw is string => {
  return typeof raw === 'string' && /^\d{6}$/.test(raw.trim());
};

const hashOtp = (email: string, purpose: OtpPurpose, code: string): string => {
  return crypto
    .createHmac('sha256', RUNTIME_HMAC_SECRET)
    .update(`${purpose}:${email}:${code}`)
    .digest('hex');
};

const timingSafeHexEqual = (aHex: string, bHex: string): boolean => {
  if (aHex.length !== bHex.length) return false;
  const bufA = Buffer.from(aHex, 'hex');
  const bufB = Buffer.from(bHex, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const hashPasswordScrypt = (password: string, salt?: string): { salt: string; hash: string } => {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
};

const verifyPasswordScrypt = (password: string, record: PasswordOverrideRecord): boolean => {
  const { hash } = hashPasswordScrypt(password, record.salt);
  return timingSafeHexEqual(hash, record.hash);
};

const escapeHtml = (input: string): string => {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// Signed Server Auth Token (for sessions authenticated after password reset)
const signServerAuthToken = (email: string): string => {
  const now = Date.now();
  const payload = {
    email,
    iat: now,
    exp: now + SERVER_TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_HMAC_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `aqs.${encodedPayload}.${sig}`;
};

const verifyServerAuthToken = (token: string): { email: string; iatSeconds: number } | null => {
  if (!token.startsWith('aqs.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_HMAC_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      email?: unknown;
      iat?: unknown;
      exp?: unknown;
    };
    const email = normalizeAgribankEmail(parsed.email);
    const exp = Number(parsed.exp);
    const iat = Number(parsed.iat);
    if (!email || !Number.isFinite(exp) || Date.now() > exp) return null;
    return { email, iatSeconds: Number.isFinite(iat) ? Math.floor(iat / 1000) : 0 };
  } catch {
    return null;
  }
};

// Signed short-lived single-use Reset Proof Token (issued after 6-digit OTP verification)
const signResetProofToken = (email: string, nonce: string, expiresAt: number): string => {
  const payload = { email, nonce, exp: expiresAt, purpose: 'reset_proof' };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_HMAC_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `aqr.${encodedPayload}.${sig}`;
};

const verifyResetProofToken = (
  token: string,
  expectedEmail: string
): { ok: true } | { ok: false; error: string } => {
  if (!token.startsWith('aqr.')) {
    return { ok: false, error: 'Phiên xác nhận mã không hợp lệ. Vui lòng xác nhận lại mã 6 số.' };
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, error: 'Phiên xác nhận mã không hợp lệ.' };
  }
  const [, encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) {
    return { ok: false, error: 'Phiên xác nhận mã không hợp lệ.' };
  }
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_HMAC_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return { ok: false, error: 'Phiên xác nhận mã không hợp lệ.' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      email?: unknown;
      nonce?: unknown;
      exp?: unknown;
      purpose?: unknown;
    };
    const email = normalizeAgribankEmail(parsed.email);
    const nonce = typeof parsed.nonce === 'string' ? parsed.nonce : '';
    const exp = Number(parsed.exp);
    if (
      parsed.purpose !== 'reset_proof' ||
      !email ||
      email !== expectedEmail ||
      !nonce ||
      !Number.isFinite(exp) ||
      Date.now() > exp
    ) {
      return { ok: false, error: 'Phiên xác nhận mã đã hết hạn. Vui lòng yêu cầu và xác nhận lại mã 6 số.' };
    }
    const stored = storeCache.resetProofs[expectedEmail];
    if (!stored || Date.now() > stored.expiresAt) {
      delete storeCache.resetProofs[expectedEmail];
      persistStore();
      return { ok: false, error: 'Phiên xác nhận mã đã hết hạn. Vui lòng yêu cầu mã mới.' };
    }
    const nonceA = Buffer.from(nonce);
    const nonceB = Buffer.from(stored.nonce);
    if (nonceA.length !== nonceB.length || !crypto.timingSafeEqual(nonceA, nonceB)) {
      return { ok: false, error: 'Phiên xác nhận mã không hợp lệ hoặc đã được sử dụng.' };
    }
    delete storeCache.resetProofs[expectedEmail];
    persistStore();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Phiên xác nhận mã không hợp lệ.' };
  }
};

// Cached Google x509 public certificates for verifying Firebase ID Tokens
let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

const getGoogleSecureTokenCerts = async (): Promise<Record<string, string>> => {
  if (cachedGoogleCerts && Date.now() < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase public certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  cachedGoogleCerts = { certs, expiresAt: Date.now() + ttlSec * 1000 };
  return certs;
};

interface VerifiedFirebaseClaims {
  email: string;
  uid: string;
  authTimeSeconds: number;
}

const verifyFirebaseIdToken = async (token: string): Promise<VerifiedFirebaseClaims | null> => {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = parts;
  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      aud?: unknown;
      iss?: unknown;
      sub?: unknown;
      exp?: unknown;
      iat?: unknown;
      auth_time?: unknown;
      email?: unknown;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(Number(payload.exp)) || Number(payload.exp) <= nowSec) return null;
    if (!Number.isFinite(Number(payload.iat)) || Number(payload.iat) > nowSec + 300) return null;
    if (typeof payload.sub !== 'string' || !payload.sub) return null;
    const email = normalizeAgribankEmail(payload.email);
    if (!email) return null;

    const certs = await getGoogleSecureTokenCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigBuf = Buffer.from(signatureB64, 'base64url');
    if (!verifier.verify(certPem, sigBuf)) return null;

    return {
      email,
      uid: payload.sub,
      authTimeSeconds: Number(payload.auth_time) || Number(payload.iat) || 0,
    };
  } catch {
    return null;
  }
};

const verifyCallerAuth = async (
  req: Request
): Promise<{ email: string; uid?: string; authTimeSeconds: number; kind: 'firebase' | 'server' } | null> => {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (!token) return null;

  const serverVerified = verifyServerAuthToken(token);
  if (serverVerified) {
    return {
      email: serverVerified.email,
      authTimeSeconds: serverVerified.iatSeconds,
      kind: 'server',
    };
  }

  const fbVerified = await verifyFirebaseIdToken(token);
  if (fbVerified) {
    return {
      email: fbVerified.email,
      uid: fbVerified.uid,
      authTimeSeconds: fbVerified.authTimeSeconds,
      kind: 'firebase',
    };
  }
  return null;
};

// Optional Firebase Service Account helpers for syncing password resets and account deletions into Firebase Auth
const getFirebaseAdminAccessToken = async (): Promise<
  { ok: true; accessToken: string } | { ok: false; reason: 'missing_credentials' | 'failed' }
> => {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!rawJson) return { ok: false, reason: 'missing_credentials' };
  try {
    const sa = JSON.parse(rawJson) as {
      client_email?: string;
      private_key?: string;
      token_uri?: string;
    };
    if (!sa.client_email || !sa.private_key) {
      return { ok: false, reason: 'missing_credentials' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const jwtHeader = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const jwtClaims = Buffer.from(
      JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/identitytoolkit',
        aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      })
    ).toString('base64url');

    const signer = crypto.createSign('RSA-SHA256');
    signer.update(`${jwtHeader}.${jwtClaims}`);
    signer.end();
    const signature = signer.sign(sa.private_key, 'base64url');
    const assertion = `${jwtHeader}.${jwtClaims}.${signature}`;

    const tokenResp = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });
    if (!tokenResp.ok) return { ok: false, reason: 'failed' };
    const tokenData = (await tokenResp.json()) as { access_token?: string };
    if (!tokenData.access_token) return { ok: false, reason: 'failed' };
    return { ok: true, accessToken: tokenData.access_token };
  } catch (err) {
    console.warn('Could not obtain Firebase Auth admin access token:', err);
    return { ok: false, reason: 'failed' };
  }
};

const lookupFirebaseAuthLocalId = async (
  accessToken: string,
  email: string
): Promise<string | null> => {
  const lookupResp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/accounts:lookup`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ email: [email] }),
    }
  );
  if (!lookupResp.ok) return null;
  const lookupData = (await lookupResp.json()) as { users?: Array<{ localId?: string }> };
  return lookupData.users?.[0]?.localId || null;
};

const tryUpdateFirebaseAuthPassword = async (email: string, newPassword: string): Promise<boolean> => {
  try {
    const authResult = await getFirebaseAdminAccessToken();
    if (!authResult.ok) return false;
    const localId = await lookupFirebaseAuthLocalId(authResult.accessToken, email);
    if (!localId) return false;

    const updateResp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/accounts:update`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authResult.accessToken}`,
        },
        body: JSON.stringify({ localId, password: newPassword }),
      }
    );
    return updateResp.ok;
  } catch (err) {
    console.warn('Could not sync password reset to Firebase Auth:', err);
    return false;
  }
};

const tryDeleteFirebaseAuthUser = async (
  email: string
): Promise<{ deleted: boolean; reason?: 'missing_credentials' | 'not_found' | 'failed' }> => {
  try {
    const authResult = await getFirebaseAdminAccessToken();
    if (!authResult.ok) {
      return { deleted: false, reason: authResult.reason };
    }
    const localId = await lookupFirebaseAuthLocalId(authResult.accessToken, email);
    if (!localId) {
      return { deleted: false, reason: 'not_found' };
    }

    const deleteResp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/accounts:delete`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authResult.accessToken}`,
        },
        body: JSON.stringify({ localId }),
      }
    );
    if (!deleteResp.ok) {
      return { deleted: false, reason: 'failed' };
    }
    return { deleted: true };
  } catch (err) {
    console.warn('Could not delete user from Firebase Auth:', err);
    return { deleted: false, reason: 'failed' };
  }
};

// Check if an email exists in Firestore users collection or local auth store
const checkAccountExistsByEmail = async (email: string): Promise<boolean> => {
  if (email === ROOT_ADMIN_EMAIL) return true;
  if (storeCache.activationStates[email] || storeCache.passwordOverrides[email]) return true;
  try {
    const resp = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents:runQuery`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'users' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'email' },
                op: 'EQUAL',
                value: { stringValue: email },
              },
            },
            limit: 1,
          },
        }),
      }
    );
    if (resp.ok) {
      const rows = (await resp.json()) as Array<{ document?: unknown }>;
      if (Array.isArray(rows) && rows.some((r) => Boolean(r.document))) {
        return true;
      }
    }
    const listResp = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users?pageSize=500`
    );
    if (!listResp.ok) return false;
    const listData = (await listResp.json()) as {
      documents?: Array<{ fields?: { email?: { stringValue?: string } } }>;
    };
    return (listData.documents || []).some(
      (d) => (d.fields?.email?.stringValue || '').trim().toLowerCase() === email
    );
  } catch {
    return false;
  }
};

// Mailer setup (SMTP from env, or Ethereal dev preview when SMTP env vars are unset in non-production)
let etherealTransporterPromise: Promise<{
  transporter: Transporter;
  fromAddress: string;
}> | null = null;

const getMailTransporter = async (): Promise<{
  transporter: Transporter;
  fromAddress: string;
  isTestInbox: boolean;
}> => {
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const rawHost = (process.env.SMTP_HOST || '').trim();
  const inferredHost =
    !rawHost && smtpUser.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : rawHost;
  const effectivePass =
    inferredHost === 'smtp.gmail.com' ? smtpPass.replace(/\s+/g, '') : smtpPass;

  if (inferredHost && smtpUser && effectivePass) {
    const port = Number(process.env.SMTP_PORT || '587') || 587;
    const secure =
      process.env.SMTP_SECURE === 'true' || port === 465;
    const transporter = nodemailer.createTransport({
      host: inferredHost,
      port,
      secure,
      auth: {
        user: smtpUser,
        pass: effectivePass,
      },
    });
    const fromAddress =
      (process.env.SMTP_FROM || '').trim() || `"AQuiz" <${smtpUser}>`;
    return { transporter, fromAddress, isTestInbox: false };
  }

  if (isProduction) {
    throw new Error('SMTP_NOT_CONFIGURED');
  }

  if (!etherealTransporterPromise) {
    etherealTransporterPromise = (async () => {
      const testAccount = await nodemailer.createTestAccount();
      const transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      return {
        transporter,
        fromAddress: `"AQuiz" <${testAccount.user}>`,
      };
    })();
  }

  const cached = await etherealTransporterPromise;
  return { ...cached, isTestInbox: true };
};

const sendOtpEmail = async (params: {
  toEmail: string;
  purpose: OtpPurpose;
  code: string;
  fullName?: string;
}): Promise<{ previewUrl?: string }> => {
  const { transporter, fromAddress, isTestInbox } = await getMailTransporter();
  const safeName = escapeHtml((params.fullName || params.toEmail).trim());
  const isActivation = params.purpose === 'activation';
  const subject = isActivation
    ? `[AQuiz] Mã kích hoạt tài khoản của bạn: ${params.code}`
    : `[AQuiz] Mã xác nhận cấp lại mật khẩu: ${params.code}`;
  const heading = isActivation
    ? 'Kích hoạt tài khoản AQuiz'
    : 'Xác nhận cấp lại mật khẩu AQuiz';
  const description = isActivation
    ? 'Bạn vừa đăng ký tài khoản trên website AQuiz.online - Hệ thống hỗ trợ ôn thi trắc nghiệm kiến thức nghiệp vụ. Vui lòng nhập mã kích hoạt gồm 6 chữ số dưới đây để kích hoạt tài khoản:'
    : 'Hệ thống nhận được yêu cầu cấp lại mật khẩu cho tài khoản của bạn. Vui lòng nhập mã xác nhận gồm 6 chữ số dưới đây để đặt mật khẩu mới:';

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #f3d5d5;border-radius:12px;background:#ffffff;color:#1f2937;">
      <div style="background:#b22222;color:#ffffff;padding:16px 20px;border-radius:8px;margin-bottom:20px;">
        <h2 style="margin:0;font-size:18px;font-weight:700;">${heading}</h2>
      </div>
      <p style="font-size:14px;line-height:1.6;">Xin chào <strong>${safeName}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;">${description}</p>
      <div style="margin:24px 0;text-align:center;">
        <span style="display:inline-block;padding:14px 28px;background:#fef2f2;border:2px dashed #b22222;border-radius:10px;font-size:28px;font-weight:800;letter-spacing:8px;color:#b22222;font-family:monospace;">
          ${params.code}
        </span>
      </div>
      <p style="font-size:13px;color:#4b5563;line-height:1.5;">
        Mã này có hiệu lực trong vòng <strong>10 phút</strong> và chỉ sử dụng một lần. Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.
      </p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
      <p style="font-size:12px;color:#9ca3af;margin:0;">© 2026 AQuiz.online — Hệ thống hỗ trợ ôn thi trắc nghiệm kiến thức nghiệp vụ</p>
    </div>
  `;

  const text = `${heading}\n\nXin chào ${params.fullName || params.toEmail},\n${description}\n\nMã 6 số của bạn: ${params.code}\nMã có hiệu lực trong 10 phút.`;

  const info = await transporter.sendMail({
    from: fromAddress,
    to: params.toEmail,
    subject,
    text,
    html,
  });

  if (isTestInbox) {
    const rawPreview = nodemailer.getTestMessageUrl(info);
    if (typeof rawPreview === 'string' && rawPreview.startsWith('https://ethereal.email/')) {
      return { previewUrl: rawPreview };
    }
  }
  return {};
};

const issueOtpAndSend = async (params: {
  email: string;
  purpose: OtpPurpose;
  fullName?: string;
}): Promise<{ cooldownRemaining?: number; previewUrl?: string }> => {
  const key = `${params.purpose}:${params.email}`;
  const now = Date.now();
  const existing = storeCache.otps[key];
  if (existing && now - existing.sentAt < OTP_RESEND_COOLDOWN_MS) {
    const remaining = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.sentAt)) / 1000);
    return { cooldownRemaining: remaining };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(params.email, params.purpose, code);

  // Persist OTP before/after sending; rollback if mail send fails
  storeCache.otps[key] = {
    email: params.email,
    purpose: params.purpose,
    otpHash,
    expiresAt: now + OTP_TTL_MS,
    sentAt: now,
    attempts: 0,
  };
  persistStore();

  try {
    const { previewUrl } = await sendOtpEmail({
      toEmail: params.email,
      purpose: params.purpose,
      code,
      fullName: params.fullName,
    });
    return { previewUrl };
  } catch (err) {
    delete storeCache.otps[key];
    persistStore();
    throw err;
  }
};

const verifyOtpCode = (
  email: string,
  purpose: OtpPurpose,
  code: string
): { ok: true } | { ok: false; error: string } => {
  const key = `${purpose}:${email}`;
  const record = storeCache.otps[key];
  if (!record) {
    return { ok: false, error: 'Mã xác nhận không tồn tại hoặc đã hết hạn. Vui lòng gửi lại mã mới.' };
  }
  if (Date.now() > record.expiresAt) {
    delete storeCache.otps[key];
    persistStore();
    return { ok: false, error: 'Mã xác nhận đã hết hạn (quá 10 phút). Vui lòng gửi lại mã mới.' };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    delete storeCache.otps[key];
    persistStore();
    return { ok: false, error: 'Bạn đã nhập sai mã quá số lần quy định. Vui lòng yêu cầu mã mới.' };
  }

  const incomingHash = hashOtp(email, purpose, code.trim());
  if (!timingSafeHexEqual(incomingHash, record.otpHash)) {
    record.attempts += 1;
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      delete storeCache.otps[key];
    }
    persistStore();
    return { ok: false, error: 'Mã xác nhận không đúng. Vui lòng kiểm tra lại email.' };
  }

  delete storeCache.otps[key];
  persistStore();
  return { ok: true };
};

export const handleSendActivationCode = async (req: Request, res: Response) => {
  try {
    const caller = await verifyCallerAuth(req);
    if (!caller) {
      return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    }

    const ip = getClientIp(req);
    if (!checkRateLimit(`send_act:${ip}`, 12, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' });
    }

    const email = caller.email;
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.slice(0, 120) : undefined;

    if (email === ROOT_ADMIN_EMAIL) {
      storeCache.activationStates[email] = {
        isActivated: true,
        activatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      persistStore();
      return res.json({ success: true, alreadyActivated: true });
    }

    const existingState = storeCache.activationStates[email];
    if (existingState?.isActivated) {
      return res.json({ success: true, alreadyActivated: true, activatedAt: existingState.activatedAt });
    }

    if (!existingState) {
      storeCache.activationStates[email] = {
        isActivated: false,
        updatedAt: new Date().toISOString(),
      };
      persistStore();
    }

    const result = await issueOtpAndSend({
      email,
      purpose: 'activation',
      fullName,
    });

    if (result.cooldownRemaining) {
      return res.status(429).json({
        error: `Vui lòng đợi ${result.cooldownRemaining} giây trước khi gửi lại mã kích hoạt.`,
        cooldownRemaining: result.cooldownRemaining,
      });
    }

    return res.json({
      success: true,
      cooldownSeconds: 60,
      ...(result.previewUrl ? { previewUrl: result.previewUrl } : {}),
    });
  } catch (err: any) {
    if (err?.message === 'SMTP_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'Hệ thống chưa cấu hình máy chủ gửi email (SMTP). Vui lòng liên hệ quản trị viên.',
      });
    }
    console.error('Error sending activation code:', err);
    return res.status(500).json({ error: 'Không thể gửi email mã kích hoạt. Vui lòng thử lại sau.' });
  }
};

export const handleVerifyActivationCode = async (req: Request, res: Response) => {
  try {
    const caller = await verifyCallerAuth(req);
    if (!caller) {
      return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    }

    const ip = getClientIp(req);
    if (!checkRateLimit(`verify_act:${ip}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút.' });
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!isSixDigitCode(rawCode)) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mã kích hoạt gồm 6 chữ số.' });
    }

    const check = verifyOtpCode(caller.email, 'activation', rawCode);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }

    const activatedAt = new Date().toISOString();
    storeCache.activationStates[caller.email] = {
      isActivated: true,
      activatedAt,
      updatedAt: activatedAt,
    };
    persistStore();

    return res.json({ success: true, isActivated: true, activatedAt });
  } catch (err) {
    console.error('Error verifying activation code:', err);
    return res.status(500).json({ error: 'Không thể xác thực mã kích hoạt. Vui lòng thử lại.' });
  }
};

export const handleGetActivationStatus = async (req: Request, res: Response) => {
  const caller = await verifyCallerAuth(req);
  if (!caller) {
    return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' });
  }
  if (caller.email === ROOT_ADMIN_EMAIL) {
    return res.json({ isActivated: true });
  }
  const state = storeCache.activationStates[caller.email];
  return res.json({
    isActivated: state ? state.isActivated : null,
    activatedAt: state?.activatedAt,
  });
};

export const handleAdminSetUserActivated = async (req: Request, res: Response) => {
  const caller = await verifyCallerAuth(req);
  if (!caller || caller.email !== ROOT_ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Chỉ quản trị viên cấp cao mới có quyền thực hiện thao tác này.' });
  }
  const targetEmail = normalizeAgribankEmail(req.body?.email);
  if (!targetEmail) {
    return res.status(400).json({ error: 'Email tài khoản không hợp lệ.' });
  }
  const activated = Boolean(req.body?.isActivated);
  const now = new Date().toISOString();
  storeCache.activationStates[targetEmail] = {
    isActivated: activated,
    ...(activated ? { activatedAt: now } : {}),
    updatedAt: now,
  };
  persistStore();
  return res.json({ success: true, isActivated: activated });
};

export const handleAdminResetUserPassword = async (req: Request, res: Response) => {
  try {
    const caller = await verifyCallerAuth(req);
    if (!caller || caller.email !== ROOT_ADMIN_EMAIL) {
      return res.status(403).json({
        error: 'Chỉ quản trị viên cấp cao mới có quyền đặt lại mật khẩu tài khoản.',
      });
    }

    const targetEmail = normalizeAgribankEmail(req.body?.email);
    if (!targetEmail) {
      return res.status(400).json({ error: 'Email tài khoản không hợp lệ.' });
    }
    if (targetEmail === ROOT_ADMIN_EMAIL) {
      return res.status(403).json({
        error: 'Không hỗ trợ đặt lại mật khẩu tài khoản Quản trị viên gốc tại mục này.',
      });
    }

    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : newPassword;

    if (newPassword.length < PASSWORD_MIN_LENGTH || newPassword.length > PASSWORD_MAX_LENGTH) {
      return res.status(400).json({
        error: `Mật khẩu mới phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`,
      });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Mật khẩu nhập lại không khớp.' });
    }

    const syncedToFirebase = await tryUpdateFirebaseAuthPassword(targetEmail, newPassword);
    if (syncedToFirebase) {
      delete storeCache.passwordOverrides[targetEmail];
    } else {
      const { salt, hash } = hashPasswordScrypt(newPassword);
      storeCache.passwordOverrides[targetEmail] = {
        salt,
        hash,
        updatedAt: new Date().toISOString(),
        updatedAtMs: Date.now(),
      };
    }

    delete storeCache.resetProofs[targetEmail];
    delete storeCache.otps[`reset:${targetEmail}`];
    persistStore();

    return res.json({ success: true });
  } catch (err) {
    console.error('Error resetting user password by admin:', err);
    return res.status(500).json({
      error: 'Không thể đặt lại mật khẩu cho tài khoản này. Vui lòng thử lại.',
    });
  }
};

export const handleAdminDeleteUser = async (req: Request, res: Response) => {
  try {
    const caller = await verifyCallerAuth(req);
    if (!caller || caller.email !== ROOT_ADMIN_EMAIL) {
      return res.status(403).json({
        error: 'Chỉ quản trị viên cấp cao mới có quyền xóa tài khoản.',
      });
    }

    const targetEmail = normalizeAgribankEmail(req.body?.email);
    if (!targetEmail) {
      return res.status(400).json({ error: 'Email tài khoản không hợp lệ.' });
    }
    if (targetEmail === ROOT_ADMIN_EMAIL) {
      return res.status(403).json({
        error: 'Không thể xóa tài khoản Quản trị viên gốc hệ thống.',
      });
    }

    // Clear all local server-side auth records so re-registration starts cleanly
    delete storeCache.activationStates[targetEmail];
    delete storeCache.passwordOverrides[targetEmail];
    delete storeCache.resetProofs[targetEmail];
    delete storeCache.resetRequestHistory[targetEmail];
    delete storeCache.otps[`activation:${targetEmail}`];
    delete storeCache.otps[`reset:${targetEmail}`];
    persistStore();

    const authDeleteResult = await tryDeleteFirebaseAuthUser(targetEmail);

    return res.json({
      success: true,
      authDeleted: authDeleteResult.deleted,
      ...(authDeleteResult.reason ? { authDeleteReason: authDeleteResult.reason } : {}),
    });
  } catch (err) {
    console.error('Error deleting user by admin:', err);
    return res.status(500).json({
      error: 'Không thể xóa dữ liệu xác thực của tài khoản này.',
    });
  }
};

const getResetSpamStatus = (
  email: string
): { blocked: boolean; remainingSeconds: number; activeTimestamps: number[] } => {
  const now = Date.now();
  const prev = Array.isArray(storeCache.resetRequestHistory[email])
    ? storeCache.resetRequestHistory[email]
    : [];
  const activeTimestamps = prev
    .filter((ts) => typeof ts === 'number' && Number.isFinite(ts) && now - ts < RESET_SPAM_WINDOW_MS)
    .sort((a, b) => a - b);

  if (activeTimestamps.length !== prev.length) {
    if (activeTimestamps.length > 0) {
      storeCache.resetRequestHistory[email] = activeTimestamps;
    } else {
      delete storeCache.resetRequestHistory[email];
    }
    persistStore();
  }

  if (activeTimestamps.length >= RESET_SPAM_MAX_REQUESTS) {
    const oldest = activeTimestamps[0];
    const remainingSeconds = Math.max(
      1,
      Math.ceil((oldest + RESET_SPAM_WINDOW_MS - now) / 1000)
    );
    return { blocked: true, remainingSeconds, activeTimestamps };
  }

  return { blocked: false, remainingSeconds: 0, activeTimestamps };
};

const formatResetWaitTime = (seconds: number): string => {
  if (seconds >= 60) {
    return `${Math.ceil(seconds / 60)} phút`;
  }
  return `${seconds} giây`;
};

export const handleRequestPasswordReset = async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`req_reset:${ip}`, 15, RESET_SPAM_WINDOW_MS)) {
      return res.status(429).json({ error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' });
    }

    const email = normalizeAgribankEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({ error: 'Địa chỉ email phải thuộc tên miền nội bộ @agribank.com.vn.' });
    }

    const exists = await checkAccountExistsByEmail(email);
    if (!exists) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản nào được đăng ký với email này.' });
    }

    const spamStatus = getResetSpamStatus(email);
    if (spamStatus.blocked) {
      return res.status(429).json({
        error: `Bạn chỉ được phép gửi yêu cầu mã xác nhận tối đa ${RESET_SPAM_MAX_REQUESTS} lần trong vòng 30 phút. Vui lòng thử lại sau ${formatResetWaitTime(spamStatus.remainingSeconds)}.`,
        retryAfterSeconds: spamStatus.remainingSeconds,
        spamBlocked: true,
      });
    }

    const result = await issueOtpAndSend({
      email,
      purpose: 'reset',
    });

    if (result.cooldownRemaining) {
      return res.status(429).json({
        error: `Vui lòng đợi ${result.cooldownRemaining} giây trước khi yêu cầu gửi lại mã.`,
        cooldownRemaining: result.cooldownRemaining,
      });
    }

    storeCache.resetRequestHistory[email] = [...spamStatus.activeTimestamps, Date.now()];
    persistStore();

    return res.json({
      success: true,
      cooldownSeconds: 60,
      remainingQuota: Math.max(0, RESET_SPAM_MAX_REQUESTS - storeCache.resetRequestHistory[email].length),
      ...(result.previewUrl ? { previewUrl: result.previewUrl } : {}),
    });
  } catch (err: any) {
    if (err?.message === 'SMTP_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'Hệ thống chưa cấu hình máy chủ gửi email (SMTP). Vui lòng liên hệ quản trị viên.',
      });
    }
    console.error('Error requesting password reset:', err);
    return res.status(500).json({ error: 'Không thể gửi mã xác nhận cấp lại mật khẩu. Vui lòng thử lại.' });
  }
};

export const handleVerifyResetCode = async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`verify_reset:${ip}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút.' });
    }

    const email = normalizeAgribankEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({ error: 'Địa chỉ email không hợp lệ.' });
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!isSixDigitCode(rawCode)) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mã xác nhận gồm 6 chữ số.' });
    }

    const check = verifyOtpCode(email, 'reset', rawCode);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }

    const nonce = crypto.randomBytes(24).toString('hex');
    const expiresAt = Date.now() + OTP_TTL_MS;
    storeCache.resetProofs[email] = { nonce, expiresAt };
    persistStore();

    const resetProofToken = signResetProofToken(email, nonce, expiresAt);
    return res.json({ success: true, resetProofToken });
  } catch (err) {
    console.error('Error verifying reset code:', err);
    return res.status(500).json({ error: 'Không thể xác nhận mã. Vui lòng thử lại.' });
  }
};

export const handleResetPassword = async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`do_reset:${ip}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút.' });
    }

    const email = normalizeAgribankEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({ error: 'Địa chỉ email không hợp lệ.' });
    }

    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    if (newPassword.length < PASSWORD_MIN_LENGTH || newPassword.length > PASSWORD_MAX_LENGTH) {
      return res.status(400).json({
        error: `Mật khẩu mới phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`,
      });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Mật khẩu nhập lại không khớp.' });
    }

    const resetProofToken =
      typeof req.body?.resetProofToken === 'string' ? req.body.resetProofToken.trim() : '';

    if (resetProofToken) {
      const proofCheck = verifyResetProofToken(resetProofToken, email);
      if (!proofCheck.ok) {
        return res.status(400).json({ error: proofCheck.error });
      }
    } else {
      const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      if (!isSixDigitCode(rawCode)) {
        return res.status(400).json({ error: 'Vui lòng xác nhận mã gồm 6 chữ số trước khi đổi mật khẩu.' });
      }
      const check = verifyOtpCode(email, 'reset', rawCode);
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }
    }

    const syncedToFirebase = await tryUpdateFirebaseAuthPassword(email, newPassword);
    if (syncedToFirebase) {
      delete storeCache.passwordOverrides[email];
    } else {
      const { salt, hash } = hashPasswordScrypt(newPassword);
      storeCache.passwordOverrides[email] = {
        salt,
        hash,
        updatedAt: new Date().toISOString(),
        updatedAtMs: Date.now(),
      };
    }
    persistStore();

    return res.json({ success: true });
  } catch (err) {
    console.error('Error resetting password:', err);
    return res.status(500).json({ error: 'Không thể cấp lại mật khẩu. Vui lòng thử lại.' });
  }
};

export const handleVerifyLoginCredentials = async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`verify_login:${ip}`, 25, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút.' });
    }

    const email = normalizeAgribankEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const firebaseIdToken = typeof req.body?.firebaseIdToken === 'string' ? req.body.firebaseIdToken.trim() : '';

    if (!email || !password) {
      return res.status(400).json({ allowed: false, error: 'Email hoặc mật khẩu không hợp lệ.' });
    }

    const override = storeCache.passwordOverrides[email];
    const state = storeCache.activationStates[email];

    // If user reset password via 6-digit OTP and server holds the new password hash:
    if (override) {
      if (!verifyPasswordScrypt(password, override)) {
        return res.status(401).json({ allowed: false, error: 'Email hoặc mật khẩu không chính xác.' });
      }
      const serverToken = signServerAuthToken(email);
      return res.json({
        allowed: true,
        serverToken,
        isActivated: email === ROOT_ADMIN_EMAIL ? true : state ? state.isActivated : null,
        activatedAt: state?.activatedAt,
      });
    }

    // No password override exists: caller must have passed Firebase Auth ID token verification
    if (!firebaseIdToken) {
      return res.status(401).json({ allowed: false, error: 'Email hoặc mật khẩu không chính xác.' });
    }
    const claims = await verifyFirebaseIdToken(firebaseIdToken);
    if (!claims || claims.email !== email) {
      return res.status(401).json({ allowed: false, error: 'Xác thực tài khoản không hợp lệ.' });
    }

    return res.json({
      allowed: true,
      isActivated: email === ROOT_ADMIN_EMAIL ? true : state ? state.isActivated : null,
      activatedAt: state?.activatedAt,
    });
  } catch (err) {
    console.error('Error verifying login credentials:', err);
    return res.status(500).json({ allowed: false, error: 'Lỗi xác thực tài khoản.' });
  }
};

export const handleChangePassword = async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`change_pwd:${ip}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' });
    }

    const caller = await verifyCallerAuth(req);
    if (!caller) {
      return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!currentPassword) {
      return res.status(400).json({ error: 'Vui lòng nhập mật khẩu cũ.' });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'Mật khẩu mới không được giống mật khẩu cũ.' });
    }
    if (newPassword.length < PASSWORD_MIN_LENGTH || newPassword.length > PASSWORD_MAX_LENGTH) {
      return res.status(400).json({
        error: `Mật khẩu mới phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`,
      });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Xác nhận mật khẩu mới không khớp.' });
    }

    const override = storeCache.passwordOverrides[caller.email];
    if (!override) {
      // Account uses Firebase Auth directly; client must reauthenticate and call updatePassword.
      return res.json({ success: true, mode: 'client_required' });
    }

    if (!verifyPasswordScrypt(currentPassword, override)) {
      return res.status(401).json({ error: 'Mật khẩu cũ không chính xác.' });
    }

    const syncedToFirebase = await tryUpdateFirebaseAuthPassword(caller.email, newPassword);
    if (syncedToFirebase) {
      delete storeCache.passwordOverrides[caller.email];
    } else {
      const { salt, hash } = hashPasswordScrypt(newPassword);
      storeCache.passwordOverrides[caller.email] = {
        salt,
        hash,
        updatedAt: new Date().toISOString(),
        updatedAtMs: Date.now(),
      };
    }

    delete storeCache.resetProofs[caller.email];
    delete storeCache.otps[`reset:${caller.email}`];
    persistStore();

    return res.json({ success: true, mode: 'server' });
  } catch (err) {
    console.error('Error changing password:', err);
    return res.status(500).json({ error: 'Không thể đổi mật khẩu. Vui lòng thử lại sau.' });
  }
};

export const handleVerifyCurrentPassword = async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`verify_cur_pwd:${ip}`, 30, 15 * 60 * 1000)) {
      return res.status(429).json({
        valid: null,
        error: 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút.',
      });
    }

    const caller = await verifyCallerAuth(req);
    if (!caller) {
      return res.status(401).json({
        valid: null,
        error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
      });
    }

    if (!checkRateLimit(`verify_cur_pwd_user:${caller.email}`, 25, 15 * 60 * 1000)) {
      return res.status(429).json({
        valid: null,
        error: 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút.',
      });
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    if (!currentPassword) {
      return res.json({ valid: false, mode: 'server' });
    }

    const override = storeCache.passwordOverrides[caller.email];
    if (!override) {
      return res.json({ valid: null, mode: 'client_required' });
    }

    const isMatch = verifyPasswordScrypt(currentPassword, override);
    return res.json({ valid: isMatch, mode: 'server' });
  } catch (err) {
    console.error('Error verifying current password:', err);
    return res.status(500).json({
      valid: null,
      error: 'Không thể kiểm tra mật khẩu cũ.',
    });
  }
};
