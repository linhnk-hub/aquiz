import React, { useState } from 'react';
import { User } from '../types';
import { User as UserIcon, LogOut, MessageSquare, Menu, X } from 'lucide-react';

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
            <div
              role="button"
              tabIndex={0}
              onClick={() => handleSelectTab('home')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleSelectTab('home');
              }}
              className="aq-logo-wrap flex items-center gap-0.5 cursor-pointer select-none transition-opacity"
            >
              <img 
                src="/aquiz_logo.png" 
                alt="AQuiz Logo" 
                className="aq-logo-img w-7 h-7 object-cover shrink-0" 
              />
              <div className="aq-logo-text text-[34px] font-black tracking-tight text-[#b22222] leading-none flex items-center h-7">
                Quiz
              </div>
            </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            <button
              onClick={() => handleSelectTab('home')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'home'
                  ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                  : 'aq-nav-link text-gray-700 hover:bg-gray-100'
              }`}
            >
              Trang chủ
            </button>

            <button
              onClick={() => handleSelectTab('periods')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'periods'
                  ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                  : 'aq-nav-link text-gray-700 hover:bg-gray-100'
              }`}
            >
              Kỳ thi
            </button>

            {currentUser && (
              <button
                onClick={() => handleSelectTab('history')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  activeTab === 'history'
                    ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                    : 'aq-nav-link text-gray-700 hover:bg-gray-100'
                }`}
              >
                Thống kê
              </button>
            )}

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => handleSelectTab('admin')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  activeTab === 'admin'
                    ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                    : 'aq-nav-link text-gray-700 hover:bg-gray-100'
                }`}
              >
                Hệ thống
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
              className="aq-nav-mobile-toggle md:hidden h-9 w-9 flex items-center justify-center rounded-lg text-gray-700 hover:bg-red-50 hover:text-[#b22222] border border-gray-200 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {currentUser ? (
              <div className="aq-nav-divider flex items-center space-x-2 sm:space-x-3 border-l pl-2.5 sm:pl-3 border-gray-200">
                <div className="text-right shrink-0">
                  <div
                    className="aq-nav-username text-xs sm:text-sm font-bold text-gray-800 cursor-pointer hover:underline leading-tight transition-colors"
                    onClick={onOpenProfile}
                  >
                    <span className="sm:hidden block">
                      {(() => {
                        const rawName = (currentUser.fullName || '').trim();
                        if (Array.from(rawName).length <= 12) return rawName;
                        const words = rawName.split(/\s+/).filter(Boolean);
                        if (words.length <= 1) {
                          const chars = Array.from(rawName);
                          const chunks: string[] = [];
                          for (let i = 0; i < chars.length; i += 12) {
                            chunks.push(chars.slice(i, i + 12).join(''));
                          }
                          return chunks.map((line, idx) => (
                            <span key={idx} className="block whitespace-nowrap">
                              {line}
                            </span>
                          ));
                        }

                        let bestFitK = -1;
                        let bestBalancedK = 1;
                        let bestBalancedMax = Infinity;

                        for (let k = 1; k < words.length; k++) {
                          const l1 = words.slice(0, k).join(' ');
                          const l2 = words.slice(k).join(' ');
                          const len1 = Array.from(l1).length;
                          const len2 = Array.from(l2).length;

                          if (len1 <= 12 && len2 <= 12) {
                            bestFitK = k;
                          }

                          const maxLen = Math.max(len1, len2);
                          if (maxLen < bestBalancedMax || (maxLen === bestBalancedMax && k > bestBalancedK)) {
                            bestBalancedMax = maxLen;
                            bestBalancedK = k;
                          }
                        }

                        const splitK = bestFitK !== -1 ? bestFitK : bestBalancedK;
                        const lines = [
                          words.slice(0, splitK).join(' '),
                          words.slice(splitK).join(' '),
                        ];

                        return lines.map((line, idx) => (
                          <span key={idx} className="block whitespace-nowrap">
                            {line}
                          </span>
                        ));
                      })()}
                    </span>
                    <span className="hidden sm:inline whitespace-nowrap">
                      {currentUser.fullName}
                    </span>
                  </div>
                </div>

                <div className="flex space-x-0.5 sm:space-x-1">
                  <button
                    onClick={onOpenFeedback}
                    title="Liên hệ"
                    className="aq-nav-icon-feedback p-1.5 sm:p-2 text-gray-500 hover:text-[#006837] hover:bg-emerald-50 rounded-lg transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    title="Đăng xuất"
                    className="aq-nav-icon-logout p-1.5 sm:p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="aq-nav-auth-btn h-9 bg-[#b22222] hover:bg-[#991b1b] text-white px-3.5 sm:px-5 rounded-lg text-xs sm:text-sm font-bold shadow-md transition-all flex items-center space-x-1.5 sm:space-x-2"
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
                ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                : 'aq-nav-link text-gray-700 hover:bg-gray-100'
            }`}
          >
            Trang chủ
          </button>

          <button
            onClick={() => handleSelectTab('periods')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === 'periods'
                ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                : 'aq-nav-link text-gray-700 hover:bg-gray-100'
            }`}
          >
            Kỳ thi
          </button>

          {currentUser && (
            <button
              onClick={() => handleSelectTab('history')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'history'
                  ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                  : 'aq-nav-link text-gray-700 hover:bg-gray-100'
              }`}
            >
              Thống kê
            </button>
          )}

          {currentUser?.role === 'admin' && (
            <button
              onClick={() => handleSelectTab('admin')}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'admin'
                  ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                  : 'aq-nav-link text-gray-700 hover:bg-gray-100'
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
