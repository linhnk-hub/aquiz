import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import {
  handleSendActivationCode,
  handleVerifyActivationCode,
  handleGetActivationStatus,
  handleAdminSetUserActivated,
  handleAdminResetUserPassword,
  handleAdminDeleteUser,
  handleRequestPasswordReset,
  handleVerifyResetCode,
  handleResetPassword,
  handleVerifyLoginCredentials,
  handleChangePassword,
  handleVerifyCurrentPassword,
} from './server/authService.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';

const normalizeOrigin = (raw: string | undefined): string | null => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
};

const buildAllowedOrigins = (): Set<string> => {
  const allowed = new Set<string>([
    'https://aquiz.online',
    'https://www.aquiz.online',
  ]);
  const appOrigin = normalizeOrigin(process.env.APP_URL);
  if (appOrigin) allowed.add(appOrigin);

  const extraOrigins = (process.env.ALLOWED_ORIGINS || '').split(',');
  for (const item of extraOrigins) {
    const origin = normalizeOrigin(item);
    if (origin) allowed.add(origin);
  }

  if (!isProduction) {
    allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:3000');
  }
  return allowed;
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '10mb' }));

  const allowedOrigins = buildAllowedOrigins();
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (typeof origin === 'string' && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  // Initialize Gemini AI client if API key exists
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

  // Auth Activation & Password Reset API Routes
  app.post('/api/auth/send-activation-code', handleSendActivationCode);
  app.post('/api/auth/verify-activation-code', handleVerifyActivationCode);
  app.get('/api/auth/activation-status', handleGetActivationStatus);
  app.post('/api/auth/admin-activate', handleAdminSetUserActivated);
  app.post('/api/auth/admin-reset-password', handleAdminResetUserPassword);
  app.post('/api/auth/admin-delete-user', handleAdminDeleteUser);
  app.post('/api/auth/request-password-reset', handleRequestPasswordReset);
  app.post('/api/auth/verify-reset-code', handleVerifyResetCode);
  app.post('/api/auth/reset-password', handleResetPassword);
  app.post('/api/auth/verify-login', handleVerifyLoginCredentials);
  app.post('/api/auth/change-password', handleChangePassword);
  app.post('/api/auth/verify-current-password', handleVerifyCurrentPassword);

  // API Routes
  app.post('/api/generate-questions', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key is not configured.' });
      }

      const { topic, targetAudience, count = 5, difficulty = 'Trung bình' } = req.body;

      const prompt = `Bạn là chuyên gia ra đề thi nghiệp vụ ngân hàng Agribank. Hãy tạo ${count} câu hỏi trắc nghiệm khách quan (4 lựa chọn A, B, C, D) về chủ đề "${topic}", dành cho đối tượng "${targetAudience}", độ khó "${difficulty}".
Yêu cầu định dạng JSON CHÍNH XÁC là một mảng JSON các object với cấu trúc sau:
[
  {
    "question": "Nội dung câu hỏi...",
    "options": ["Nội dung A", "Nội dung B", "Nội dung C", "Nội dung D"],
    "correctAnswer": 0, // số nguyên từ 0 đến 3 ứng với đáp án đúng (0: A, 1: B, 2: C, 3: D)
    "explanation": "Giải thích chi tiết theo quy định hiện hành của Agribank hoặc Ngân hàng Nhà nước...",
    "difficulty": "${difficulty}",
    "category": "${topic}"
  }
]
Chỉ trả về mảng JSON hợp lệ, không kèm markdown hoặc text giải thích nào khác.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const text = response.text || '';
      // Clean up markdown code blocks if present
      let cleanJson = text.trim();
      if (cleanJson.startsWith('```json')) {
        cleanJson = cleanJson.replace(/^```json/, '').replace(/```$/, '').trim();
      } else if (cleanJson.startsWith('```')) {
        cleanJson = cleanJson.replace(/^```/, '').replace(/```$/, '').trim();
      }

      const questions = JSON.parse(cleanJson);
      res.json({ success: true, questions });
    } catch (error: any) {
      console.error('Error generating questions with AI:', error);
      res.status(500).json({ error: error.message || 'Failed to generate questions.' });
    }
  });

  app.post('/api/explain-question', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({ error: 'Gemini API key is not configured.' });
      }

      const { question, options, correctAnswer } = req.body;

      const prompt = `Giải thích chi tiết vì sao đáp án đúng cho câu hỏi nghiệp vụ ngân hàng sau đây là chính xác theo nghiệp vụ Agribank:
Câu hỏi: ${question}
Các lựa chọn:
A. ${options[0]}
B. ${options[1]}
C. ${options[2]}
D. ${options[3]}
Đáp án đúng là: ${['A', 'B', 'C', 'D'][correctAnswer]}.

Hãy đưa ra giải thích ngắn gọn, chuyên nghiệp, chính xác theo văn bản quy định nghiệp vụ ngân hàng.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      res.json({ success: true, explanation: response.text });
    } catch (error: any) {
      console.error('Error explaining question:', error);
      res.status(500).json({ error: error.message || 'Failed to explain.' });
    }
  });

  app.all('/api/*', (_, res) => {
    res.status(404).json({ error: 'Đường dẫn API không tồn tại.' });
  });

  // Vite middleware for frontend development
  let vite: any;
  if (!isProduction) {
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use('/aquiz', express.static(distPath));
    app.use(express.static(distPath));
    app.get('*', (_, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer();
