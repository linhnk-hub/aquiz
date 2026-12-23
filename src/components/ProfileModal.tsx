import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { User as UserIcon, Mail, Phone, Building, X, CheckCircle, AlertCircle } from 'lucide-react';

const FULL_NAME_MIN_LENGTH = 6;
const FULL_NAME_MAX_LENGTH = 30;

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onUpdateUser: (updatedUser: User) => void | Promise<void>;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUpdateUser,
}) => {
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [branch, setBranch] = useState(currentUser.branch || '');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFullName(currentUser.fullName);
      setPhone(currentUser.phone || '');
      setBranch(currentUser.branch || '');
      setError('');
    }
  }, [currentUser, isOpen]);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(false), 20000);
    return () => clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 20000);
    return () => clearTimeout(timer);
  }, [error]);

  if (!isOpen) return null;

  const trimmedName = fullName.trim();
  const fullNameWarning =
    fullName.length > 0 &&
    (trimmedName.length < FULL_NAME_MIN_LENGTH || trimmedName.length > FULL_NAME_MAX_LENGTH)
      ? `Tên tài khoản phải có từ ${FULL_NAME_MIN_LENGTH} đến ${FULL_NAME_MAX_LENGTH} ký tự.`
      : '';

  const handleSubmit = async (e: React.FormEvent) => {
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
    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      onClose();
    }, 1000);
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
          <h2 className="text-xl font-black pt-2">Thông tin tài khoản</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {success && (
            <div className="bg-emerald-50 border border-emerald-200 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-[#006837]" />
                <span>Cập nhật thông tin thành công!</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccess(false)}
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
            <label className="block text-xs font-bold text-gray-700 mb-1">Số điện thoại <span className="font-normal text-gray-500">(không bắt buộc)</span></label>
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
            <label className="block text-xs font-bold text-gray-700 mb-1">Mã chi nhánh IPCAS <span className="font-normal text-gray-500">(không bắt buộc)</span></label>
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
      </div>
    </div>
  );
};
