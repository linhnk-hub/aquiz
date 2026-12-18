import React, { useState } from 'react';
import { User } from '../types';
import { Mail, Lock, Phone, User as UserIcon, Building, X, AlertCircle } from 'lucide-react';
import { db, auth } from '../firebase/firebase';
import { collection, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: User, isNewUser?: boolean) => void;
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
  const [emailPrefix, setEmailPrefix] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const findUserByEmailFromCloudOrLocal = async (fullEmail: string): Promise<User | undefined> => {
    try {
      const q = query(collection(db, 'users'), where('email', '==', fullEmail));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const docs = snap.docs.map(d => d.data() as User);
        // Prefer usr_admin or the doc with a non-default updated record
        return docs.find(d => d.id === 'usr_admin') || docs[0];
      }
      // Also check case-insensitive in case stored with uppercase
      const allSnap = await getDocs(collection(db, 'users'));
      if (!allSnap.empty) {
        const match = allSnap.docs
          .map(d => d.data() as User)
          .find(u => u.email.toLowerCase() === fullEmail);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const rawInput = emailPrefix.trim().toLowerCase();
    if (!rawInput) {
      setError('Vui lòng nhập tên tài khoản email.');
      return;
    }

    let cleanPrefix = rawInput;
    if (rawInput.includes('@')) {
      const parts = rawInput.split('@');
      if (parts.length !== 2 || !parts[0] || parts[1] !== 'agribank.com.vn') {
        setError('Địa chỉ email phải thuộc tên miền nội bộ @agribank.com.vn.');
        return;
      }
      cleanPrefix = parts[0];
    }

    if (/\s/.test(cleanPrefix)) {
      setError('Địa chỉ email không hợp lệ.');
      return;
    }

    if (!password) {
      setError('Vui lòng nhập mật khẩu.');
      return;
    }

    const fullEmail = `${cleanPrefix}@agribank.com.vn`;

    setSubmitting(true);
    try {
      if (isRegister) {
        if (!fullName.trim()) {
          setError('Vui lòng nhập họ và tên.');
          return;
        }
        if (password.length < 6) {
          setError('Mật khẩu phải có ít nhất 6 ký tự.');
          return;
        }

        const cred = await createUserWithEmailAndPassword(auth, fullEmail, password);
        const isAdmin = fullEmail === 'linhnguyenkhanh3@agribank.com.vn';
        const existing = await findUserByEmailFromCloudOrLocal(fullEmail);

        if (existing) {
          const trimmedName = fullName.trim().slice(0, 24);
          const syncedUser: User = {
            ...existing,
            fullName: trimmedName || existing.fullName,
            phone: phone.trim() || existing.phone,
            branch: branch.trim() || existing.branch,
            role: isAdmin ? 'admin' : existing.role,
          };
          setDoc(doc(db, 'users', syncedUser.id), syncedUser, { merge: true }).catch(() => {});
          onLogin(syncedUser, false);
          onClose();
          return;
        }

        const newUser: User = {
          id: isAdmin ? 'usr_admin' : cred.user.uid,
          email: fullEmail,
          fullName: fullName.trim().slice(0, 24),
          phone: phone.trim(),
          branch: branch.trim(),
          role: isAdmin ? 'admin' : 'user',
          createdAt: new Date().toISOString().split('T')[0],
        };

        onRegister(newUser);
        onLogin(newUser, false);
        onClose();
      } else {
        const cred = await signInWithEmailAndPassword(auth, fullEmail, password);
        const isAdmin = fullEmail === 'linhnguyenkhanh3@agribank.com.vn';
        const found = await findUserByEmailFromCloudOrLocal(fullEmail);

        if (!found) {
          const profileUser: User = {
            id: isAdmin ? 'usr_admin' : cred.user.uid,
            email: fullEmail,
            fullName: cleanPrefix.replace(/\./g, ' ').toUpperCase(),
            branch: '',
            role: isAdmin ? 'admin' : 'user',
            createdAt: new Date().toISOString().split('T')[0],
          };
          onRegister(profileUser);
          onLogin(profileUser, false);
          onClose();
          return;
        }

        // Ensure root admin always keeps admin role
        const syncedUser: User =
          found.email.toLowerCase() === 'linhnguyenkhanh3@agribank.com.vn' && found.role !== 'admin'
            ? { ...found, role: 'admin' }
            : found;

        onLogin(syncedUser, false);
        onClose();
      }
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-red-100">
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {isRegister && (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Tên tài khoản</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value.slice(0, 24))}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
                />
              </div>
            </div>
          )}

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
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu</label>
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
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Số điện thoại <span className="font-normal text-gray-500">(không bắt buộc)</span></label>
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
                <label className="block text-xs font-bold text-gray-700 mb-1">Mã chi nhánh IPCAS <span className="font-normal text-gray-500">(không bắt buộc)</span></label>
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
              : isRegister
                ? 'Đăng ký tài khoản'
                : 'Đăng nhập'}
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
