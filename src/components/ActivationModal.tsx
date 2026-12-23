import React, { useState, useEffect } from 'react';
import { User } from '../types';
import {
  AlertTriangle,
  KeyRound,
  RefreshCw,
  LogOut,
  X,
  CheckCircle,
  AlertCircle,
  Mail,
} from 'lucide-react';
import { apiUrl, getApiErrorMessage } from '../utils/api';

interface ActivationModalProps {
  isOpen: boolean;
  currentUser: User;
  getAuthToken: () => Promise<string | null>;
  initialNotice?: string;
  initialPreviewUrl?: string;
  onActivated: (activatedAt: string) => void | Promise<void>;
  onLogout: () => void;
  onClose: () => void;
}

export const ActivationModal: React.FC<ActivationModalProps> = ({
  isOpen,
  currentUser,
  getAuthToken,
  initialNotice,
  initialPreviewUrl,
  onActivated,
  onLogout,
  onClose,
}) => {
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCode('');
      setError('');
      setNotice(initialNotice || '');
      setPreviewUrl(
        initialPreviewUrl && initialPreviewUrl.startsWith('https://ethereal.email/')
          ? initialPreviewUrl
          : ''
      );
    }
  }, [isOpen, initialNotice, initialPreviewUrl]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 20000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 20000);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!isOpen) return null;

  const handleResendCode = async () => {
    if (resending || cooldown > 0) return;
    setError('');
    setNotice('');
    setResending(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng xuất và đăng nhập lại.');
        return;
      }
      const resp = await fetch(apiUrl('/api/auth/send-activation-code'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fullName: currentUser.fullName }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        if (Number.isFinite(Number(data?.cooldownRemaining))) {
          setCooldown(Number(data.cooldownRemaining));
        }
        setError(
          getApiErrorMessage(
            resp.status,
            data?.error,
            'Không thể gửi lại mã kích hoạt'
          )
        );
        return;
      }
      if (data?.alreadyActivated) {
        await onActivated(data.activatedAt || new Date().toISOString());
        onClose();
        return;
      }
      setCooldown(Number(data?.cooldownSeconds) || 60);
      setNotice(`Hệ thống đã gửi mã kích hoạt 6 số mới đến ${currentUser.email}.`);
      if (typeof data?.previewUrl === 'string' && data.previewUrl.startsWith('https://ethereal.email/')) {
        setPreviewUrl(data.previewUrl);
      }
    } catch {
      setError('Không thể kết nối đến máy chủ gửi email. Vui lòng thử lại.');
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanCode = code.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setError('Vui lòng nhập đầy đủ mã kích hoạt gồm 6 chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng xuất và đăng nhập lại.');
        return;
      }
      const resp = await fetch(apiUrl('/api/auth/verify-activation-code'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: cleanCode }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(
          getApiErrorMessage(
            resp.status,
            data?.error,
            'Mã kích hoạt không hợp lệ'
          )
        );
        return;
      }
      await onActivated(data?.activatedAt || new Date().toISOString());
      onClose();
    } catch {
      setError('Lỗi kết nối khi xác thực mã kích hoạt. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-red-100">
        <div className="bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 pr-8">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h2 className="text-lg font-black leading-tight">Tài khoản chưa kích hoạt</h2>
              <p className="text-xs text-white/85 mt-0.5 truncate">{currentUser.email}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerify} className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl text-xs leading-relaxed flex items-start gap-2.5">
            <Mail className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              Tài khoản của bạn hiện <b>chưa được kích hoạt</b> nên chưa thể truy cập các nội dung học tập, ôn thi. Vui lòng kiểm tra email <b>{currentUser.email}</b> và nhập mã kích hoạt gồm 6 chữ số bên dưới.
            </span>
          </div>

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

          {notice && (
            <div className="bg-emerald-50 border border-emerald-200 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <CheckCircle className="w-4 h-4 shrink-0 text-[#006837] mt-0.5" />
                <span className="leading-snug break-words">{notice}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice('')}
                aria-label="Đóng thông báo"
                title="Đóng thông báo"
                className="text-emerald-700/70 hover:text-emerald-950 hover:bg-emerald-100 p-0.5 rounded transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {previewUrl && (
            <div className="bg-blue-50 border border-blue-200 text-blue-900 px-3.5 py-2.5 rounded-lg text-xs flex items-center justify-between gap-2">
              <span>Email thử nghiệm (môi trường preview):</span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-blue-700 underline shrink-0"
              >
                Mở email
              </a>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Mã kích hoạt (6 số)
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full pl-9 pr-4 py-2.5 text-base font-mono font-black tracking-[0.4em] text-center border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || code.length !== 6}
            className="w-full bg-[#b22222] hover:bg-[#991b1b] disabled:opacity-55 text-white font-bold py-2.5 rounded-xl shadow-md transition-all text-sm"
          >
            {submitting ? 'Đang kích hoạt...' : 'Kích hoạt tài khoản'}
          </button>

          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
            <button
              type="button"
              disabled={resending || cooldown > 0}
              onClick={handleResendCode}
              className="inline-flex items-center gap-1.5 font-semibold text-[#006837] hover:underline disabled:text-gray-400 disabled:no-underline"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>
                {cooldown > 0
                  ? `Gửi lại mã (${cooldown}s)`
                  : resending
                  ? 'Đang gửi...'
                  : 'Gửi lại mã kích hoạt'}
              </span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="font-semibold text-gray-500 hover:text-gray-800"
              >
                Để sau
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
