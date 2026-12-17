import React, { useState } from 'react';
import { User } from '../types';
import { User as UserIcon, LogOut, MessageSquare, Settings, Menu, X } from 'lucide-react';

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectTab = (tab: 'home' | 'periods' | 'admin' | 'history') => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="bg-white border-b border-red-100 shadow-sm sticky top-0 z-40">
      {/* Main navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo & Title */}
          <div className="flex items-center space-x-2.5 cursor-pointer" onClick={() => handleSelectTab('home')}>
            <img src="/aquiz_logo.png" alt="AQuiz Logo" className="w-10 h-10 rounded-lg object-cover shrink-0 shadow-sm" />
            <div>
              <div className="text-xl font-black tracking-tight text-[#b22222] leading-none">
                AQuiz
              </div>
              <p className="text-[11px] font-medium tracking-wide mt-0.5">
                <span className="inline-block w-full text-center bg-[#b22222] text-white border border-[#b22222] rounded p-[1px]">
                  online
                </span>
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            <button
              onClick={() => handleSelectTab('home')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'home'
                  ? 'bg-red-50 text-[#b22222]'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Trang chủ
            </button>

            <button
              onClick={() => handleSelectTab('periods')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'periods'
                  ? 'bg-red-50 text-[#b22222]'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Dữ liệu kỳ thi
            </button>

            {currentUser && (
              <button
                onClick={() => handleSelectTab('history')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  activeTab === 'history'
                    ? 'bg-red-50 text-[#b22222]'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                Kết quả thi
              </button>
            )}

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => handleSelectTab('admin')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  activeTab === 'admin'
                    ? 'bg-red-50 text-[#b22222]'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                Quản trị hệ thống
              </button>
            )}
          </div>

          {/* Mobile Hamburger + User profile / Auth */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Mobile 3-bar Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileMenuOpen}
              className="md:hidden h-9 w-9 flex items-center justify-center rounded-lg text-gray-700 hover:bg-red-50 hover:text-[#b22222] border border-gray-200 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {currentUser ? (
              <div className="flex items-center space-x-2 sm:space-x-3 border-l pl-3 border-gray-200">
                <div className="text-right max-w-[115px] sm:max-w-none">
                  <div
                    className="text-xs sm:text-sm font-bold text-gray-800 cursor-pointer hover:underline truncate"
                    onClick={onOpenProfile}
                  >
                    {currentUser.fullName}
                  </div>
                </div>

                <div className="flex space-x-0.5 sm:space-x-1">
                  <button
                    onClick={onOpenProfile}
                    title="Cập nhật thông tin cá nhân"
                    className="p-1.5 sm:p-2 text-gray-500 hover:text-[#b22222] hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    onClick={onOpenFeedback}
                    title="Báo lỗi / Góp ý"
                    className="p-1.5 sm:p-2 text-gray-500 hover:text-[#006837] hover:bg-emerald-50 rounded-lg transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    title="Đăng xuất"
                    className="p-1.5 sm:p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="h-9 bg-[#b22222] hover:bg-[#991b1b] text-white px-3.5 sm:px-5 rounded-lg text-xs sm:text-sm font-bold shadow-md transition-all flex items-center space-x-1.5 sm:space-x-2"
              >
                <UserIcon className="w-4 h-4" />
                <span>Đăng nhập / Đăng ký</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Navigation Menu */}
      {mobileMenuOpen && (
        <nav className="md:hidden border-t border-red-100 bg-white px-4 py-2 space-y-1 shadow-md">
          <button
            onClick={() => handleSelectTab('home')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'home'
                ? 'bg-red-50 text-[#b22222]'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Trang chủ
          </button>

          <button
            onClick={() => handleSelectTab('periods')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'periods'
                ? 'bg-red-50 text-[#b22222]'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Dữ liệu kỳ thi
          </button>

          {currentUser && (
            <button
              onClick={() => handleSelectTab('history')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'history'
                  ? 'bg-red-50 text-[#b22222]'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Kết quả thi
            </button>
          )}

          {currentUser?.role === 'admin' && (
            <button
              onClick={() => handleSelectTab('admin')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'admin'
                  ? 'bg-red-50 text-[#b22222]'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Quản trị hệ thống
            </button>
          )}
        </nav>
      )}
    </header>
  );
};
