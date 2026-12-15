import React from 'react';
import { User } from '../types';
import { Shield, BookOpen, User as UserIcon, LogOut, History, MessageSquare, Settings, Calendar } from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  activeTab: 'home' | 'periods' | 'admin' | 'history';
  setActiveTab: (tab: 'home' | 'periods' | 'admin' | 'history') => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenFeedback: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  setActiveTab,
  onOpenAuth,
  onOpenProfile,
  onOpenFeedback,
  onLogout,
}) => {
  return (
    <header className="bg-white border-b border-red-100 shadow-sm sticky top-0 z-40">
      {/* Main navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('home')}>
            <div>
              <div className="text-2xl font-black tracking-tight text-[#b22222]">
                AQuiz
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
              <span>Trang chủ</span>
            </button>

            <button
              onClick={() => setActiveTab('periods')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 ${
                activeTab === 'periods'
                  ? 'bg-red-50 text-[#b22222]'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Calendar className="w-4 h-4 text-[#006837]" />
              <span>Dữ liệu kỳ thi</span>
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
                  <div className="text-sm font-bold text-gray-800 cursor-pointer hover:underline" onClick={onOpenProfile}>
                    {currentUser.fullName}
                  </div>
                  <div className="text-xs text-[#006837] font-medium">{currentUser.email}</div>
                </div>

                <div className="flex space-x-1">
                  <button
                    onClick={onOpenProfile}
                    title="Cập nhật thông tin cá nhân"
                    className="p-2 text-gray-500 hover:text-[#b22222] hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    onClick={onOpenFeedback}
                    title="Báo lỗi / Góp ý"
                    className="p-2 text-gray-500 hover:text-[#006837] hover:bg-emerald-50 rounded-lg transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                  <button
                    onClick={onLogout}
                    title="Đăng xuất"
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-md transition-all flex items-center space-x-2"
              >
                <UserIcon className="w-4 h-4" />
                <span>Đăng nhập / Đăng ký</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
