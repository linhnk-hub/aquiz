import React, { useState } from 'react';
import { User } from '../types';
import { Mail, Lock, Phone, User as UserIcon, Building, X, AlertCircle } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: User) => void;
  users: User[];
  onRegister: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  users,
  onRegister,
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Strict email check: must end with @agribank.com.vn
    if (!email.toLowerCase().endsWith('@agribank.com.vn')) {
      setError('Email bắt buộc phải thuộc tên miền nội bộ (@agribank.com.vn).');
      return;
    }

    if (isRegister) {
      if (!fullName.trim()) {
        setError('Vui lòng nhập họ và tên.');
        return;
      }
      if (password.length < 5) {
        setError('Mật khẩu phải có ít nhất 5 ký tự.');
        return;
      }

      // Check if user already exists
      const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        setError('Email này đã được đăng ký trên hệ thống.');
        return;
      }

      const newUser: User = {
        id: `usr_${Date.now()}`,
        email: email.toLowerCase(),
        fullName,
        phone,
        branch,
        role: email.toLowerCase() === 'admin@agribank.com.vn' ? 'admin' : 'user',
        createdAt: new Date().toISOString().split('T')[0],
      };

      onRegister(newUser);
      onLogin(newUser);
      onClose();
    } else {
      // Login
      const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!found) {
        // If not found in demo users, auto-register for convenience if email is valid
        const newUser: User = {
          id: `usr_${Date.now()}`,
          email: email.toLowerCase(),
          fullName: email.split('@')[0].replace('.', ' ').toUpperCase(),
          branch: '',
          role: email.toLowerCase() === 'admin@agribank.com.vn' ? 'admin' : 'user',
          createdAt: new Date().toISOString().split('T')[0],
        };
        onRegister(newUser);
        onLogin(newUser);
        onClose();
        return;
      }

      onLogin(found);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-red-100">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black pt-2">
            {isRegister ? 'Đăng ký tài khoản AQuiz' : 'Đăng nhập hệ thống AQuiz'}
          </h2>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {isRegister && (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Họ và tên *</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Email nội bộ * <span className="text-[10px] text-gray-400 font-normal">(@agribank.com.vn)</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="email"
                required
                placeholder="tennv@agribank.com.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu *</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="password"
                required
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
              />
            </div>
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Số điện thoại (không bắt buộc)</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="0912345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mã chi nhánh IPCAS (không bắt buộc)</label>
                <div className="relative">
                  <Building className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Mã chi nhánh..."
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
            className="w-full bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-lg shadow-md transition-all text-sm mt-2"
          >
            {isRegister ? 'Đăng ký tài khoản' : 'Đăng nhập'}
          </button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }}
              className="text-xs text-[#006837] hover:underline font-semibold"
            >
              {isRegister ? 'Đã có tài khoản? Đăng nhập ngay' : 'Chưa có tài khoản? Đăng ký mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
