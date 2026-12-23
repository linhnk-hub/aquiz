import React, { useState, useEffect, useRef } from 'react';
import { User } from '../types';
import {
  User as UserIcon,
  Mail,
  Phone,
  Building,
  Lock,
  Check,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react';

const FULL_NAME_MIN_LENGTH = 6;
const FULL_NAME_MAX_LENGTH = 30;
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_LENGTH = 30;

type AccountSettingsTab = 'info' | 'password';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onUpdateUser: (updatedUser: User) => void | Promise<void>;
  onChangePassword?: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onVerifyCurrentPassword?: (
    currentPassword: string
  ) => Promise<{ valid: boolean | null; error?: string }>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUpdateUser,
  onChangePassword,
  onVerifyCurrentPassword,
}) => {
  const [activeTab, setActiveTab] = useState<AccountSettingsTab>('info');

  // Info tab state
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [branch, setBranch] = useState(currentUser.branch || '');

  // Password tab state
  const [oldPassword, setOldPassword] = useState('');
  const [oldPasswordStatus, setOldPasswordStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [oldPasswordCheckError, setOldPasswordCheckError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const checkReqIdRef = useRef(0);
  const lastCheckedOldPwdRef = useRef<string | null>(null);
  const checkingOldPwdRef = useRef<string | null>(null);

  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab('info');
      setFullName(currentUser.fullName);
      setPhone(currentUser.phone || '');
      setBranch(currentUser.branch || '');
      setOldPassword('');
      setOldPasswordStatus('idle');
      setOldPasswordCheckError('');
      lastCheckedOldPwdRef.current = null;
      checkReqIdRef.current += 1;
      setNewPassword('');
      setConfirmNewPassword('');
      setChangingPassword(false);
      setSuccessMsg('');
      setError('');
    }
  }, [currentUser, isOpen]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => setSuccessMsg(''), 20000);
    return () => clearTimeout(timer);
  }, [successMsg]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 20000);
    return () => clearTimeout(timer);
  }, [error]);

  const runOldPasswordCheck = async (pwd: string) => {
    if (!onVerifyCurrentPassword) return;
    if (!pwd || pwd.length < PASSWORD_MIN_LENGTH || pwd.length > PASSWORD_MAX_LENGTH) {
      checkReqIdRef.current += 1;
      lastCheckedOldPwdRef.current = null;
      checkingOldPwdRef.current = null;
      setOldPasswordStatus('idle');
      setOldPasswordCheckError('');
      return;
    }
    if (
      checkingOldPwdRef.current === pwd ||
      (lastCheckedOldPwdRef.current === pwd && oldPasswordStatus !== 'idle')
    ) {
      return;
    }

    const reqId = ++checkReqIdRef.current;
    checkingOldPwdRef.current = pwd;
    setOldPasswordStatus('checking');
    setOldPasswordCheckError('');
    const result = await onVerifyCurrentPassword(pwd);
    if (checkReqIdRef.current !== reqId) return;

    checkingOldPwdRef.current = null;
    lastCheckedOldPwdRef.current = pwd;
    if (result.valid === true) {
      setOldPasswordStatus('valid');
      setOldPasswordCheckError('');
    } else if (result.valid === false) {
      setOldPasswordStatus('invalid');
      setOldPasswordCheckError('Mật khẩu cũ không chính xác.');
    } else {
      setOldPasswordStatus('idle');
      setOldPasswordCheckError(result.error || '');
    }
  };

  useEffect(() => {
    if (!isOpen || activeTab !== 'password' || !onVerifyCurrentPassword) return;
    if (!oldPassword || oldPassword.length < PASSWORD_MIN_LENGTH || oldPassword.length > PASSWORD_MAX_LENGTH) {
      checkReqIdRef.current += 1;
      lastCheckedOldPwdRef.current = null;
      checkingOldPwdRef.current = null;
      setOldPasswordStatus('idle');
      setOldPasswordCheckError('');
      return;
    }
    if (
      checkingOldPwdRef.current === oldPassword ||
      (lastCheckedOldPwdRef.current === oldPassword && oldPasswordStatus !== 'idle')
    ) {
      return;
    }
    const timer = setTimeout(() => {
      void runOldPasswordCheck(oldPassword);
    }, 550);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oldPassword, activeTab, isOpen, onVerifyCurrentPassword]);

  if (!isOpen) return null;

  const switchTab = (next: AccountSettingsTab) => {
    setActiveTab(next);
    setError('');
    setSuccessMsg('');
  };

  const trimmedName = fullName.trim();
  const fullNameWarning =
    fullName.length > 0 &&
    (trimmedName.length < FULL_NAME_MIN_LENGTH || trimmedName.length > FULL_NAME_MAX_LENGTH)
      ? `Tên tài khoản phải có từ ${FULL_NAME_MIN_LENGTH} đến ${FULL_NAME_MAX_LENGTH} ký tự.`
      : '';

  const isNewPasswordLengthValid =
    newPassword.length >= PASSWORD_MIN_LENGTH && newPassword.length <= PASSWORD_MAX_LENGTH;
  const isNewSameAsOld =
    oldPassword.length > 0 && newPassword.length > 0 && newPassword === oldPassword;
  const isNewPasswordValid = isNewPasswordLengthValid && !isNewSameAsOld;
  const newPasswordWarning =
    newPassword.length > 0
      ? isNewSameAsOld
        ? 'Mật khẩu mới không được giống mật khẩu cũ.'
        : !isNewPasswordLengthValid
        ? `Mật khẩu mới phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`
        : ''
      : '';
  const isConfirmMatched =
    isNewPasswordValid && confirmNewPassword.length > 0 && newPassword === confirmNewPassword;
  const confirmPasswordWarning =
    confirmNewPassword.length > 0 && confirmNewPassword !== newPassword
      ? 'Xác nhận mật khẩu mới không khớp.'
      : '';
  const canSavePassword =
    Boolean(onChangePassword) &&
    oldPassword.length > 0 &&
    oldPasswordStatus !== 'invalid' &&
    isConfirmMatched &&
    !changingPassword;

  const handleInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (trimmedName.length < FULL_NAME_MIN_LENGTH || trimmedName.length > FULL_NAME_MAX_LENGTH) {
      setError(`Tên tài khoản phải có từ ${FULL_NAME_MIN_LENGTH} đến ${FULL_NAME_MAX_LENGTH} ký tự.`);
      return;
    }
    setError('');
    const updated: User = {
      ...currentUser,
      fullName: trimmedName,
      phone: phone.trim(),
      branch: branch.trim(),
    };
    await onUpdateUser(updated);
    setSuccessMsg('Cập nhật thông tin thành công!');
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1000);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangePassword) return;
    setError('');
    setSuccessMsg('');

    if (!oldPassword) {
      setError('Vui lòng nhập mật khẩu cũ.');
      return;
    }
    if (newPassword === oldPassword) {
      setError('Mật khẩu mới không được giống mật khẩu cũ.');
      return;
    }
    if (!isNewPasswordLengthValid) {
      setError(`Mật khẩu mới phải có từ ${PASSWORD_MIN_LENGTH} đến ${PASSWORD_MAX_LENGTH} ký tự.`);
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    setChangingPassword(true);
    try {
      const result = await onChangePassword(oldPassword, newPassword, confirmNewPassword);
      if (!result.ok) {
        if ((result.error || '').toLowerCase().includes('mật khẩu cũ không chính xác')) {
          lastCheckedOldPwdRef.current = oldPassword;
          setOldPasswordStatus('invalid');
          setOldPasswordCheckError('Mật khẩu cũ không chính xác.');
        }
        setError(result.error || 'Không thể đổi mật khẩu. Vui lòng thử lại.');
        return;
      }
      setOldPassword('');
      setOldPasswordStatus('idle');
      setOldPasswordCheckError('');
      lastCheckedOldPwdRef.current = null;
      checkReqIdRef.current += 1;
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccessMsg('Đổi mật khẩu thành công!');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-red-100">
        <div className="aq-modal-header bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="aq-modal-close-btn absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black pt-2">Thiết lập tài khoản</h2>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Thiết lập tài khoản"
          className="flex border-b border-gray-200 bg-gray-50/70"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'info'}
            onClick={() => switchTab('info')}
            className={`flex-1 py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'info'
                ? 'border-[#b22222] text-[#b22222] bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-100/70'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Thông tin</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'password'}
            onClick={() => switchTab('password')}
            className={`flex-1 py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'password'
                ? 'border-[#b22222] text-[#b22222] bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-100/70'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Mật khẩu</span>
          </button>
        </div>

        {activeTab === 'info' ? (
          <form onSubmit={handleInfoSubmit} className="p-6 space-y-4">
            {successMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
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

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full pl-9 pr-4 py-2 text-sm bg-gray-100 border border-gray-300 rounded-lg text-gray-600 cursor-not-allowed font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Tên tài khoản</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] outline-none"
                />
              </div>
              {fullNameWarning && (
                <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fullNameWarning}</span>
                </p>
              )}
            </div>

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
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] outline-none"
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
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] outline-none"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
            {successMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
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

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu cũ</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => {
                    const next = e.target.value;
                    setOldPassword(next);
                    if (lastCheckedOldPwdRef.current !== next) {
                      checkReqIdRef.current += 1;
                      lastCheckedOldPwdRef.current = null;
                      checkingOldPwdRef.current = null;
                      setOldPasswordStatus('idle');
                      setOldPasswordCheckError('');
                    }
                  }}
                  onBlur={() => {
                    if (oldPassword.length >= PASSWORD_MIN_LENGTH && oldPassword.length <= PASSWORD_MAX_LENGTH) {
                      void runOldPasswordCheck(oldPassword);
                    }
                  }}
                  className={`w-full pl-9 pr-9 py-2 text-sm border rounded-lg outline-none transition-colors ${
                    oldPasswordStatus === 'valid'
                      ? 'bg-white border-emerald-400 text-gray-900 focus:ring-2 focus:ring-[#006837] focus:border-[#006837]'
                      : 'bg-white border-gray-300 text-gray-900 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
                  }`}
                />
                {oldPasswordStatus === 'checking' && (
                  <span
                    aria-label="Đang kiểm tra mật khẩu cũ"
                    className="absolute right-3 top-2.5 text-gray-400 pointer-events-none"
                  >
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </span>
                )}
                {oldPasswordStatus === 'valid' && (
                  <span
                    title="Mật khẩu cũ chính xác"
                    className="absolute right-3 top-2.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center pointer-events-none shadow-xs"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              {oldPasswordCheckError && (
                <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{oldPasswordCheckError}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu mới</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`w-full pl-9 pr-9 py-2 text-sm border rounded-lg outline-none transition-colors ${
                    isNewPasswordValid
                      ? 'bg-white border-emerald-400 text-gray-900 focus:ring-2 focus:ring-[#006837] focus:border-[#006837]'
                      : 'bg-white border-gray-300 text-gray-900 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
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
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className={`w-full pl-9 pr-9 py-2 text-sm border rounded-lg outline-none transition-colors ${
                    isConfirmMatched
                      ? 'bg-white border-emerald-400 text-gray-900 focus:ring-2 focus:ring-[#006837] focus:border-[#006837]'
                      : 'bg-white border-gray-300 text-gray-900 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
                  }`}
                />
                {isConfirmMatched && (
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

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={changingPassword}
                className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs disabled:opacity-50"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={!canSavePassword}
                className={`flex-1 font-bold py-2.5 rounded-xl text-xs transition-all ${
                  canSavePassword
                    ? 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md cursor-pointer'
                    : 'bg-gray-200 text-gray-400 shadow-none opacity-75 cursor-not-allowed'
                }`}
              >
                {changingPassword ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
