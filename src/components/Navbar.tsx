import React from 'react';
import { User } from '../types';
import { Shield, BookOpen, User as UserIcon, LogOut, History } from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  activeTab: 'home' | 'admin' | 'history';
  setActiveTab: (tab: 'home' | 'admin' | 'history') => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  setActiveTab,
  onOpenAuth,
  onLogout,
}) => {
  return (
    <header className="bg-white border-b border-red-100 shadow-sm sticky top-0 z-40">
      {/* Top corporate banner */}
      <div className="bg-[#b22222] text-white text-xs py-1.5 px-4 font-medium">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <span>🌾 Hệ thống Ôn luyện Nghiệp vụ Trực tuyến</span>
            <span className="hidden md:inline">|</span>
            <span className="hidden md:inline">aQuiz E-Learning Center</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="bg-[#006837] px-2 py-0.5 rounded text-[11px] font-bold">aQuiz v2.6</span>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="w-10 h-10 rounded-lg bg-[#b22222] flex items-center justify-center text-white font-bold text-xl shadow-md border-2 border-[#006837]">
              aQ
            </div>
            <div>
              <div className="text-xl font-black tracking-tight text-[#b22222] flex items-center space-x-1.5">
                <span>aQuiz</span>
                <span className="text-xs bg-red-100 text-[#b22222] px-1.5 py-0.5 rounded-full font-semibold border border-red-200">
                  Professional
                </span>
              </div>
              <p className="text-xs text-gray-500 font-medium tracking-wide">Ôn thi nghiệp vụ</p>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            <button
              onClick={() => setActiveTab('home')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 ${
                activeTab === 'home'
                  ? 'bg-red-50 text-[#b22222]'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <BookOpen className="w-4 h-4 text-[#006837]" />
              <span>Trang chủ & Đề thi</span>
            </button>

            {currentUser && (
              <button
                onClick={() => setActiveTab('history')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 ${
                  activeTab === 'history'
                    ? 'bg-red-50 text-[#b22222]'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <History className="w-4 h-4 text-[#006837]" />
                <span>Lịch sử thi</span>
              </button>
            )}

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 ${
                  activeTab === 'admin'
                    ? 'bg-red-50 text-[#b22222]'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Shield className="w-4 h-4 text-[#b22222]" />
                <span>Quản trị hệ thống</span>
              </button>
            )}
          </div>

          {/* User profile / Auth */}
          <div className="flex items-center space-x-3">
            {currentUser ? (
              <div className="flex items-center space-x-3 border-l pl-3 border-gray-200">
                <div className="text-right hidden sm:block">
                  <div className="text-sm font-bold text-gray-800">{currentUser.fullName}</div>
                  <div className="text-xs text-[#006837] font-medium">{currentUser.email}</div>
                </div>
                <div className="w-9 h-9 rounded-full bg-emerald-100 border border-[#006837] flex items-center justify-center text-[#006837] font-bold text-sm">
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
                <button
                  onClick={onLogout}
                  title="Đăng xuất"
                  className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-md transition-all flex items-center space-x-2"
              >
                <UserIcon className="w-4 h-4" />
                <span>Đăng nhập / Đăng ký (@agribank.com.vn)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
