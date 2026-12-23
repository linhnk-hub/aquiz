import React, { useState, useEffect, useRef } from 'react';
import { User } from '../types';
import {
  Mail,
  Lock,
  Phone,
  User as UserIcon,
  Building,
  X,
  AlertCircle,
  CheckCircle,
  Check,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { db, auth } from '../firebase/firebase';
import { collection, doc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { apiUrl, getApiErrorMessage } from '../utils/api';

export interface LoginMetaOptions {
  serverToken?: string;
  activationPreviewUrl?: string;
  activationNotice?: string;
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: User, isNewUser?: boolean, options?: LoginMetaOptions) => void;
  users: User[];
  onRegister: (user: User) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

const ROOT_ADMIN_EMAIL = 'admin@agribank.com.vn';
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_LENGTH = 30;
const FULL_NAME_MIN_LENGTH = 6;
const FULL_NAME_MAX_LENGTH = 30;
const EMAIL_NAME_MIN_LENGTH = 6;
const EMAIL_NAME_MAX_LENGTH = 50;
const NOTICE_AUTO_CLOSE_MS = 20000;
const RESET_SPAM_MAX_REQUESTS = 3;
const RESET_SPAM_WINDOW_MS = 30 * 60 * 1000;
const RESET_SPAM_STORAGE_KEY = 'aquiz_reset_req_history_v1';

const getLocalResetTimestamps = (email: string): number[] => {
  try {
    const raw = window.localStorage.getItem(RESET_SPAM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const list = Array.isArray(parsed?.[email]) ? parsed[email] : [];
    const now = Date.now();
    return list.filter(
      (ts): ts is number => typeof ts === 'number' && Number.isFinite(ts) && now - ts < RESET_SPAM_WINDOW_MS
    );
  } catch {
    return [];
  }
};

const recordLocalResetTimestamp = (email: string): void => {
  try {
    const raw = window.localStorage.getItem(RESET_SPAM_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number[]>) : {};
    const active = getLocalResetTimestamps(email);
    active.push(Date.now());
    parsed[email] = active;
    window.localStorage.setItem(RESET_SPAM_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage errors
  }
};

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  users,
  onRegister,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [emailPrefix, setEmailPrefix] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('');

  // Forgot password state
  const [resetCode, setResetCode] = useState('');
  const [isResetCodeVerified, setIsResetCodeVerified] = useState(false);
  const [resetProofToken, setResetProofToken] = useState('');
  const [requestingResetCode, setRequestingResetCode] = useState(false);
  const [verifyingResetCode, setVerifyingResetCode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetCooldown, setResetCooldown] = useState(0);
  const [resetPreviewUrl, setResetPreviewUrl] = useState('');
  const [resetSentNotice, setResetSentNotice] = useState('');
  const newPasswordInputRef = useRef<HTMLInputElement | null>(null);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (resetCooldown <= 0 || isResetCodeVerified) return;
    const timer = setTimeout(() => setResetCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resetCooldown, isResetCodeVerified]);

  useEffect(() => {
    if (!resetSentNotice) return;
    const timer = setTimeout(() => {
      setResetSentNotice('');
    }, NOTICE_AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [resetSentNotice]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => {
      setError('');
    }, NOTICE_AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => {
      setSuccessMsg('');
    }, NOTICE_AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [successMsg]);

  if (!isOpen) return null;

  const resetFeedback = () => {
    setError('');
    setSuccessMsg('');
  };

  const resetForgotState = () => {
    setResetCode('');
    setIsResetCodeVerified(false);
    setResetProofToken('');
    setNewPassword('');
    setConfirmNewPassword('');
    setResetCooldown(0);
    setResetPreviewUrl('');
    setResetSentNotice('');
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    resetFeedback();
    if (nextMode === 'forgot') {
      resetForgotState();
    }
  };

  const extractEmailPrefix = (raw: string): string => {
    const rawInput = raw.trim().toLowerCase();
    if (!rawInput) return '';
    if (rawInput.includes('@')) {
      return rawInput.split('@')[0] || '';
    }
    return rawInput;
  };

  const getEmailPrefixLengthError = (
    rawPrefix: string,
    allowRootAdmin: boolean
  ): string => {
    if (!rawPrefix) return '';
    if (allowRootAdmin && rawPrefix === 'admin') return '';
    if (rawPrefix.length < EMAIL_NAME_MIN_LENGTH || rawPrefix.length > EMAIL_NAME_MAX_LENGTH) {
      return `Tên email phải có từ ${EMAIL_NAME_MIN_LENGTH} đến ${EMAIL_NAME_MAX_LENGTH} ký tự.`;
    }
    return '';
  };

  const parseAgribankEmail = (
    raw: string,
    allowRootAdmin = false
  ): { email?: string; prefix?: string; error?: string } => {
    const rawInput = raw.trim().toLowerCase();
    if (!rawInput) {
      return { error: 'Vui lòng nhập tên email.' };
    }
    let cleanPrefix = rawInput;
    if (rawInput.includes('@')) {
      const parts = rawInput.split('@');
      if (parts.length !== 2 || !parts[0] || parts[1] !== 'agribank.com.vn') {
        return { error: 'Địa chỉ email phải thuộc tên miền nội bộ @agribank.com.vn.' };
      }
      cleanPrefix = parts[0];
    }
    if (/\s/.test(cleanPrefix)) {
      return { error: 'Địa chỉ email không hợp lệ.' };
    }
    const lengthErr = getEmailPrefixLengthError(cleanPrefix, allowRootAdmin);
    if (lengthErr) {
      return { error: lengthErr };
    }
    return { email: `${cleanPrefix}@agribank.com.vn`, prefix: cleanPrefix };
  };

  const findUserByEmailFromCloudOrLocal = async (fullEmail: string): Promise<User | undefined> => {
    try {
      const q = query(collection(db, 'users'), where('email', '==', fullEmail));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const docs = snap.docs.map((d) => d.data() as User);
        return docs.find((d) => d.id === 'usr_admin') || docs[0];
      }
      const allSnap = await getDocs(collection(db, 'users'));
      if (!allSnap.empty) {
        const match = allSnap.docs
          .map((d) => d.data() as User)
          .find((u) => u.email.toLowerCase() === fullEmail);
        if (match) return match;
      }
    } catch {
      // Fallback to local state if offline
    }
    return users.find((u) => u.email.toLowerCase() === fullEmail);
  };

  const getAuthErrorMessage = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-email':
        return 'Email hoặc mật khẩu không chính xác.';
      case 'auth/email-already-in-use':
        return 'Email này đã được đăng ký trên hệ thống. Vui lòng đăng nhập.';
      case 'auth/weak-password':
        return 'Mật khẩu phải có ít nhất 6 ký tự.';
      case 'auth/too-many-requests':
        return 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.';
      case 'auth/operation-not-allowed':
        return 'Chức năng đăng nhập Email/Mật khẩu chưa được bật trên Firebase Console (project aquiz26).';
      default:
        return 'Không thể xác thực tài khoản. Vui lòng kiểm tra lại email và mật khẩu.';
    }
  };

  const handleRequestResetCode = async () => {
    if (requestingResetCode || resetCooldown > 0 || isResetCodeVerified) return;
    resetFeedback();

    const parsed = parseAgribankEmail(emailPrefix, true);
    if (!parsed.email) {
      setError(parsed.error || 'Email không hợp lệ.');
      return;
    }

    const recentHits = getLocalResetTimestamps(parsed.email);
    if (recentHits.length >= RESET_SPAM_MAX_REQUESTS) {
      const oldest = Math.min(...recentHits);
      const waitMins = Math.max(1, Math.ceil((oldest + RESET_SPAM_WINDOW_MS - Date.now()) / 60000));
      setError(
        `Bạn chỉ được phép gửi yêu cầu mã xác nhận tối đa ${RESET_SPAM_MAX_REQUESTS} lần trong vòng 30 phút. Vui lòng thử lại sau khoảng ${waitMins} phút.`
      );
      return;
    }

    setRequestingResetCode(true);
    try {
      const resp = await fetch(apiUrl('/api/auth/request-password-reset'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: parsed.email }),
      });
      const rawText = await resp.text().catch(() => '');
      let data: Record<string, any> = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!resp.ok) {
        if (Number.isFinite(Number(data?.cooldownRemaining))) {
          setResetCooldown(Number(data.cooldownRemaining));
        }
        setError(
          getApiErrorMessage(
            resp.status,
            data?.error,
            'Không thể gửi mã xác nhận cấp lại mật khẩu'
          )
        );
        return;
      }

      recordLocalResetTimestamp(parsed.email);
      setResetCooldown(Number(data?.cooldownSeconds) || 60);
      setIsResetCodeVerified(false);
      setResetProofToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResetPreviewUrl(
        typeof data?.previewUrl === 'string' && data.previewUrl.startsWith('https://ethereal.email/')
          ? data.previewUrl
          : ''
      );
      setResetSentNotice(`Hệ thống đã gửi mã xác nhận đến email ${parsed.email}.`);
    } catch {
      setError('Không thể kết nối đến máy chủ gửi email. Vui lòng thử lại.');
    } finally {
      setRequestingResetCode(false);
    }
  };

  const handleVerifyResetCode = async (overrideCode?: string) => {
    if (verifyingResetCode || isResetCodeVerified) return;
    resetFeedback();

    const parsed = parseAgribankEmail(emailPrefix, true);
    if (!parsed.email) {
      setError(parsed.error || 'Vui lòng nhập địa chỉ email trước.');
      return;
    }
    const cleanCode = (overrideCode ?? resetCode).replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setError('Vui lòng nhập đầy đủ mã xác nhận gồm 6 chữ số.');
      return;
    }

    setVerifyingResetCode(true);
    try {
      const resp = await fetch(apiUrl('/api/auth/verify-reset-code'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: parsed.email, code: cleanCode }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.resetProofToken) {
        setIsResetCodeVerified(false);
        setResetProofToken('');
        setError(
          getApiErrorMessage(
            resp.status,
            data?.error,
            'Mã xác nhận không đúng hoặc đã hết hạn'
          )
        );
        return;
      }

      setResetProofToken(String(data.resetProofToken));
      setIsResetCodeVerified(true);
      setResetCooldown(0);
      setResetSentNotice('');
      setError('');
      setSuccessMsg('Xác nhận thành công');
      setTimeout(() => newPasswordInputRef.current?.focus(), 50);
    } catch {
      setError('Lỗi kết nối khi xác nhận mã. Vui lòng thử lại.');
    } finally {
      setVerifyingResetCode(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    const parsed = parseAgribankEmail(emailPrefix, true);
    if (!parsed.email) {
      setError(parsed.error || 'Email không hợp lệ.');
      return;
    }
    if (!isResetCodeVerified || !resetProofToken) {
      setError('Vui lòng nhập và xác nhận mã gồm 6 chữ số trước khi đặt mật khẩu mới.');
      return;
    }
    if (newPassword.length < PASSWORD_MIN_LENGTH || newPassword.length > PASSWORD_MAX_LENGTH) {
      setError(`Mật khẩu mới phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch(apiUrl('/api/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: parsed.email,
          resetProofToken,
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(
          getApiErrorMessage(
            resp.status,
            data?.error,
            'Không thể cấp lại mật khẩu'
          )
        );
        return;
      }

      setMode('login');
      setPassword('');
      resetForgotState();
      setSuccessMsg('Cấp lại mật khẩu thành công!\nVui lòng đăng nhập bằng mật khẩu mới.');
    } catch {
      setError('Lỗi kết nối khi cấp lại mật khẩu. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    const parsed = parseAgribankEmail(emailPrefix, mode === 'login');
    if (!parsed.email || !parsed.prefix) {
      setError(parsed.error || 'Địa chỉ email không hợp lệ.');
      return;
    }
    if (!password) {
      setError('Vui lòng nhập mật khẩu.');
      return;
    }

    const fullEmail = parsed.email;
    const cleanPrefix = parsed.prefix;

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const trimmedName = fullName.trim();
        if (trimmedName.length < FULL_NAME_MIN_LENGTH || trimmedName.length > FULL_NAME_MAX_LENGTH) {
          setError(`Tên tài khoản phải có từ ${FULL_NAME_MIN_LENGTH} đến ${FULL_NAME_MAX_LENGTH} ký tự.`);
          return;
        }
        if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
          setError(`Mật khẩu phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`);
          return;
        }

        const cred = await createUserWithEmailAndPassword(auth, fullEmail, password);
        const isAdmin = fullEmail === ROOT_ADMIN_EMAIL;
        const existing = await findUserByEmailFromCloudOrLocal(fullEmail);

        let activationPreviewUrl = '';
        let activationNotice = '';

        if (!isAdmin) {
          try {
            const idToken = await cred.user.getIdToken();
            const actResp = await fetch(apiUrl('/api/auth/send-activation-code'), {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({ fullName: trimmedName }),
            });
            const actData = await actResp.json().catch(() => ({}));
            if (actResp.ok) {
              activationNotice = `Hệ thống đã gửi mã kích hoạt gồm 6 số đến ${fullEmail}.`;
              if (
                typeof actData?.previewUrl === 'string' &&
                actData.previewUrl.startsWith('https://ethereal.email/')
              ) {
                activationPreviewUrl = actData.previewUrl;
              }
            } else if (actData?.error) {
              activationNotice = String(actData.error);
            }
          } catch {
            // Non-blocking: user is recorded unactivated and can resend from activation dialog
          }
        }

        if (existing) {
          const syncedUser: User = {
            ...existing,
            fullName: trimmedName || existing.fullName,
            phone: phone.trim() || existing.phone,
            branch: branch.trim() || existing.branch,
            role: isAdmin ? 'admin' : 'user',
            isActivated: isAdmin ? true : existing.isActivated ?? false,
          };
          setDoc(doc(db, 'users', syncedUser.id), syncedUser, { merge: true }).catch(() => {});
          onLogin(syncedUser, false, { activationPreviewUrl, activationNotice });
          onClose();
          return;
        }

        const safeAdminId = users.some(
          (u) => u.id === 'usr_admin' && u.email.toLowerCase() !== ROOT_ADMIN_EMAIL
        )
          ? cred.user.uid
          : 'usr_admin';

        const newUser: User = {
          id: isAdmin ? safeAdminId : cred.user.uid,
          email: fullEmail,
          fullName: trimmedName,
          phone: phone.trim(),
          branch: branch.trim(),
          role: isAdmin ? 'admin' : 'user',
          isActivated: isAdmin ? true : false,
          createdAt: new Date().toISOString().split('T')[0],
        };

        onRegister(newUser);
        onLogin(newUser, false, { activationPreviewUrl, activationNotice });
        onClose();
      } else {
        let fbCredUid: string | null = null;
        let firebaseIdToken = '';
        let fbError: unknown = null;

        try {
          const cred = await signInWithEmailAndPassword(auth, fullEmail, password);
          fbCredUid = cred.user.uid;
          firebaseIdToken = await cred.user.getIdToken();
        } catch (err) {
          fbError = err;
        }

        let serverVerify: {
          allowed?: boolean;
          serverToken?: string;
          isActivated?: boolean | null;
          activatedAt?: string;
          error?: string;
        } | null = null;

        try {
          const verifyResp = await fetch(apiUrl('/api/auth/verify-login'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: fullEmail,
              password,
              firebaseIdToken,
            }),
          });
          serverVerify = await verifyResp.json().catch(() => null);
        } catch {
          serverVerify = null;
        }

        if (fbError) {
          if (!serverVerify?.allowed || !serverVerify?.serverToken) {
            setError(serverVerify?.error || getAuthErrorMessage(fbError));
            return;
          }
        } else if (serverVerify && serverVerify.allowed === false) {
          await signOut(auth).catch(() => {});
          setError(serverVerify.error || 'Email hoặc mật khẩu không chính xác.');
          return;
        }

        const isAdmin = fullEmail === ROOT_ADMIN_EMAIL;
        const found = await findUserByEmailFromCloudOrLocal(fullEmail);

        if (!found) {
          const resolvedActivated =
            isAdmin || serverVerify?.isActivated === true
              ? true
              : serverVerify?.isActivated === false
              ? false
              : true;
          const safeAdminId = users.some(
            (u) => u.id === 'usr_admin' && u.email.toLowerCase() !== ROOT_ADMIN_EMAIL
          )
            ? fbCredUid || `usr_${Date.now()}`
            : 'usr_admin';
          const profileUser: User = {
            id: isAdmin ? safeAdminId : fbCredUid || `usr_${Date.now()}`,
            email: fullEmail,
            fullName: cleanPrefix.replace(/\./g, ' ').toUpperCase(),
            branch: '',
            role: isAdmin ? 'admin' : 'user',
            isActivated: resolvedActivated,
            ...(serverVerify?.activatedAt ? { activatedAt: serverVerify.activatedAt } : {}),
            createdAt: new Date().toISOString().split('T')[0],
          };
          onRegister(profileUser);
          onLogin(profileUser, false, { serverToken: serverVerify?.serverToken });
          onClose();
          return;
        }

        const effectiveActivated = isAdmin
          ? true
          : found.isActivated === true || serverVerify?.isActivated === true
          ? true
          : found.isActivated === false || serverVerify?.isActivated === false
          ? false
          : true;

        const syncedUser: User = {
          ...found,
          role: isAdmin ? 'admin' : 'user',
          isActivated: effectiveActivated,
          ...(effectiveActivated && (found.activatedAt || serverVerify?.activatedAt)
            ? { activatedAt: found.activatedAt || serverVerify?.activatedAt }
            : {}),
        };

        if (found.role !== syncedUser.role) {
          updateDoc(doc(db, 'users', syncedUser.id), { role: syncedUser.role }).catch(() => {});
        }

        onLogin(syncedUser, false, { serverToken: serverVerify?.serverToken });
        onClose();
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (mode === 'register' && code === 'auth/email-already-in-use') {
        const existingProfile = await findUserByEmailFromCloudOrLocal(fullEmail);
        if (!existingProfile) {
          setError(
            'Email này vẫn còn trong Firebase Authentication dù hồ sơ đã bị xóa khỏi danh sách. Bạn có thể đăng nhập bằng mật khẩu cũ để tạo lại hồ sơ, dùng Quên mật khẩu, hoặc liên hệ quản trị viên xóa email trong mục Authentication.'
          );
          return;
        }
      }
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const renderHeaderTitle = () => {
    switch (mode) {
      case 'register':
        return 'Đăng ký tài khoản AQuiz';
      case 'forgot':
        return 'Cấp lại mật khẩu';
      default:
        return 'Đăng nhập hệ thống AQuiz';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[92vh] flex flex-col overflow-hidden border border-red-100">
        <div className="bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-6 relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black pt-2">{renderHeaderTitle()}</h2>
        </div>

        {mode === 'forgot' ? (
          (() => {
            const isNewPasswordValid =
              isResetCodeVerified &&
              newPassword.length >= PASSWORD_MIN_LENGTH &&
              newPassword.length <= PASSWORD_MAX_LENGTH;
            const newPasswordWarning =
              isResetCodeVerified &&
              newPassword.length > 0 &&
              (newPassword.length < PASSWORD_MIN_LENGTH || newPassword.length > PASSWORD_MAX_LENGTH)
                ? `Mật khẩu mới phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`
                : '';
            const isPasswordsMatched =
              isNewPasswordValid && confirmNewPassword.length > 0 && newPassword === confirmNewPassword;
            const confirmPasswordWarning =
              isResetCodeVerified &&
              confirmNewPassword.length > 0 &&
              confirmNewPassword !== newPassword
                ? 'Mật khẩu nhập lại không khớp.'
                : '';
            const forgotEmailWarning = getEmailPrefixLengthError(extractEmailPrefix(emailPrefix), true);
            const isRequestDisabled = requestingResetCode || resetCooldown > 0 || isResetCodeVerified;
            const canSubmitReset = isResetCodeVerified && isPasswordsMatched && !submitting;
            return (
              <form onSubmit={handleResetPasswordSubmit} className="p-6 space-y-4 overflow-y-auto">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-lg text-xs flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                      <span className="leading-snug break-words">{error}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setError('')}
                      aria-label="Đóng thông báo"
                      title="Đóng thông báo"
                      className="text-red-700/70 hover:text-red-900 hover:bg-red-100 p-0.5 rounded transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <p className="text-xs text-gray-600 leading-relaxed">
                  Nhập địa chỉ email tài khoản của bạn. Hệ thống sẽ gửi mã xác nhận cấp lại mật khẩu đến email này.
                </p>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
                  <div className="flex rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-[#b22222] focus-within:border-[#b22222]">
                    <div className="relative flex-grow flex items-center">
                      <Mail className="absolute left-3 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        required
                        value={emailPrefix}
                        onChange={(e) => {
                          setEmailPrefix(e.target.value);
                          if (isResetCodeVerified || resetProofToken) {
                            setIsResetCodeVerified(false);
                            setResetProofToken('');
                            setNewPassword('');
                            setConfirmNewPassword('');
                          }
                        }}
                        className="w-full pl-9 pr-2 py-2 text-sm outline-none bg-transparent"
                      />
                    </div>
                    <div className="bg-gray-100 text-gray-600 px-3 py-2 text-xs font-bold flex items-center border-l border-gray-300 select-none">
                      @agribank.com.vn
                    </div>
                  </div>
                  {forgotEmailWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{forgotEmailWarning}</span>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isRequestDisabled}
                  onClick={() => void handleRequestResetCode()}
                  className={`w-full font-bold py-2.5 rounded-lg transition-all text-sm ${
                    isRequestDisabled
                      ? 'bg-gray-200 text-gray-400 shadow-none opacity-75 cursor-not-allowed'
                      : 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md cursor-pointer'
                  }`}
                >
                  {requestingResetCode
                    ? 'Đang gửi yêu cầu...'
                    : isResetCodeVerified
                    ? 'Đã gửi yêu cầu'
                    : resetCooldown > 0
                    ? `Gửi lại yêu cầu (${resetCooldown}s)`
                    : 'Gửi yêu cầu'}
                </button>

                {resetPreviewUrl && (
                  <div className="bg-blue-50 border border-blue-200 text-blue-900 px-3.5 py-2.5 rounded-lg text-xs flex items-center justify-between gap-2">
                    <span>Email thử nghiệm (môi trường preview):</span>
                    <a
                      href={resetPreviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-blue-700 underline shrink-0"
                    >
                      Mở email
                    </a>
                  </div>
                )}

                {resetSentNotice && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="bg-emerald-50 border border-emerald-200 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <CheckCircle className="w-4 h-4 shrink-0 text-[#006837] mt-0.5" />
                      <span className="leading-snug break-words">{resetSentNotice}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResetSentNotice('')}
                      aria-label="Đóng thông báo"
                      title="Đóng thông báo"
                      className="text-emerald-700/70 hover:text-emerald-950 hover:bg-emerald-100 p-0.5 rounded transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Mã xác nhận (6 số)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-grow">
                      <KeyRound
                        className={`absolute left-3 top-2.5 w-4 h-4 ${
                          isResetCodeVerified ? 'text-gray-300' : 'text-gray-400'
                        }`}
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        disabled={verifyingResetCode || isResetCodeVerified}
                        value={resetCode}
                        onChange={(e) => {
                          const next = e.target.value.replace(/\D/g, '').slice(0, 6);
                          setResetCode(next);
                          if (next.length === 6 && emailPrefix.trim() && !isResetCodeVerified && !verifyingResetCode) {
                            void handleVerifyResetCode(next);
                          }
                        }}
                        placeholder="000000"
                        className={`w-full pl-9 pr-4 py-2 text-sm font-mono font-bold tracking-[0.35em] border rounded-lg outline-none transition-colors ${
                          isResetCodeVerified
                            ? 'bg-gray-100 border-gray-200 text-gray-400 opacity-60 cursor-not-allowed'
                            : 'border-gray-300 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
                        }`}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={verifyingResetCode || isResetCodeVerified || resetCode.replace(/\D/g, '').length !== 6}
                      onClick={() => void handleVerifyResetCode()}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold shrink-0 transition-colors ${
                        isResetCodeVerified
                          ? 'bg-gray-200 text-gray-400 border border-gray-200 opacity-60 cursor-not-allowed'
                          : 'bg-[#006837] hover:bg-[#00522b] disabled:bg-gray-200 disabled:text-gray-500 text-white'
                      }`}
                    >
                      {verifyingResetCode
                        ? 'Đang kiểm tra...'
                        : isResetCodeVerified
                        ? 'Đã xác nhận'
                        : 'Xác nhận'}
                    </button>
                  </div>
                </div>

                {isResetCodeVerified && successMsg && (
                  <div className="bg-emerald-50 border border-emerald-300 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle className="w-4 h-4 shrink-0 text-[#006837]" />
                      <span>{successMsg}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSuccessMsg('')}
                      aria-label="Đóng thông báo"
                      title="Đóng thông báo"
                      className="text-emerald-700/70 hover:text-emerald-950 hover:bg-emerald-100 p-0.5 rounded transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu mới</label>
                  <div className="relative">
                    <Lock className={`absolute left-3 top-2.5 w-4 h-4 ${isResetCodeVerified ? 'text-gray-400' : 'text-gray-300'}`} />
                    <input
                      ref={newPasswordInputRef}
                      type="password"
                      required
                      disabled={!isResetCodeVerified}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={`w-full pl-9 pr-9 py-2 text-sm border rounded-lg outline-none transition-colors ${
                        isResetCodeVerified
                          ? isNewPasswordValid
                            ? 'bg-white border-emerald-400 text-gray-900 focus:ring-2 focus:ring-[#006837] focus:border-[#006837]'
                            : 'bg-white border-gray-300 text-gray-900 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
                          : 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                      }`}
                    />
                    {isNewPasswordValid && (
                      <span
                        title="Mật khẩu hợp lệ"
                        className="absolute right-3 top-2.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center pointer-events-none shadow-xs"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  {newPasswordWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{newPasswordWarning}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Nhập lại mật khẩu mới</label>
                  <div className="relative">
                    <Lock className={`absolute left-3 top-2.5 w-4 h-4 ${isResetCodeVerified ? 'text-gray-400' : 'text-gray-300'}`} />
                    <input
                      type="password"
                      required
                      disabled={!isResetCodeVerified}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className={`w-full pl-9 pr-9 py-2 text-sm border rounded-lg outline-none transition-colors ${
                        isResetCodeVerified
                          ? isPasswordsMatched
                            ? 'bg-white border-emerald-400 text-gray-900 focus:ring-2 focus:ring-[#006837] focus:border-[#006837]'
                            : 'bg-white border-gray-300 text-gray-900 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
                          : 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                      }`}
                    />
                    {isPasswordsMatched && (
                      <span
                        title="Mật khẩu trùng khớp"
                        className="absolute right-3 top-2.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center pointer-events-none shadow-xs"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  {confirmPasswordWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{confirmPasswordWarning}</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!canSubmitReset}
                  className={`w-full font-bold py-2.5 rounded-lg transition-all text-sm ${
                    canSubmitReset
                      ? 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md cursor-pointer'
                      : 'bg-gray-200 text-gray-400 shadow-none opacity-75 cursor-not-allowed'
                  }`}
                >
                  {submitting ? 'Đang cập nhật...' : 'Hoàn thành'}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1 text-xs text-[#006837] hover:underline font-semibold"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại đăng nhập</span>
                  </button>
                </div>
              </form>
            );
          })()
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-lg text-xs flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                  <span className="leading-snug break-words">{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError('')}
                  aria-label="Đóng thông báo"
                  title="Đóng thông báo"
                  className="text-red-700/70 hover:text-red-900 hover:bg-red-100 p-0.5 rounded transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {successMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <CheckCircle className="w-4 h-4 shrink-0 text-[#006837] mt-0.5" />
                  <span className="leading-snug whitespace-pre-line break-words">{successMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSuccessMsg('')}
                  aria-label="Đóng thông báo"
                  title="Đóng thông báo"
                  className="text-emerald-700/70 hover:text-emerald-950 hover:bg-emerald-100 p-0.5 rounded transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {mode === 'register' && (() => {
              const trimmedName = fullName.trim();
              const fullNameWarning =
                fullName.length > 0 &&
                (trimmedName.length < FULL_NAME_MIN_LENGTH || trimmedName.length > FULL_NAME_MAX_LENGTH)
                  ? `Tên tài khoản phải có từ ${FULL_NAME_MIN_LENGTH} đến ${FULL_NAME_MAX_LENGTH} ký tự.`
                  : '';
              return (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tên tài khoản</label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
                    />
                  </div>
                  {fullNameWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fullNameWarning}</span>
                    </p>
                  )}
                </div>
              );
            })()}

            {(() => {
              const emailWarning = getEmailPrefixLengthError(
                extractEmailPrefix(emailPrefix),
                mode === 'login'
              );
              return (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
                  <div className="flex rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-[#b22222] focus-within:border-[#b22222]">
                    <div className="relative flex-grow flex items-center">
                      <Mail className="absolute left-3 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        required
                        value={emailPrefix}
                        onChange={(e) => setEmailPrefix(e.target.value)}
                        className="w-full pl-9 pr-2 py-2 text-sm outline-none bg-transparent"
                      />
                    </div>
                    <div className="bg-gray-100 text-gray-600 px-3 py-2 text-xs font-bold flex items-center border-l border-gray-300 select-none">
                      @agribank.com.vn
                    </div>
                  </div>
                  {emailWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{emailWarning}</span>
                    </p>
                  )}
                </div>
              );
            })()}

            {(() => {
              const passwordWarning =
                mode === 'register' &&
                password.length > 0 &&
                (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH)
                  ? `Mật khẩu phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`
                  : '';
              return (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-gray-700">Mật khẩu</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-semibold text-[#b22222] hover:underline"
                      >
                        Cấp lại mật khẩu
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
                    />
                  </div>
                  {passwordWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{passwordWarning}</span>
                    </p>
                  )}
                </div>
              );
            })()}

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Số điện thoại <span className="font-normal text-gray-500">(không bắt buộc)</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Mã chi nhánh IPCAS <span className="font-normal text-gray-500">(không bắt buộc)</span>
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#b22222] hover:bg-[#991b1b] disabled:opacity-60 text-white font-bold py-2.5 rounded-lg shadow-md transition-all text-sm mt-2"
            >
              {submitting
                ? 'Đang xử lý...'
                : mode === 'register'
                ? 'Đăng ký tài khoản'
                : 'Đăng nhập'}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => switchMode(mode === 'register' ? 'login' : 'register')}
                className="text-xs text-[#006837] hover:underline font-semibold"
              >
                {mode === 'register'
                  ? 'Đăng nhập tài khoản'
                  : 'Tạo tài khoản'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
