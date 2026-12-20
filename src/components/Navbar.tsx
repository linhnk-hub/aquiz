import React, { useState, useRef, useEffect } from 'react';
import { User, AqSkin } from '../types';
import {
  User as UserIcon,
  LogOut,
  MessageSquare,
  ChevronDown,
  Palette,
  Check,
} from 'lucide-react';
import { DEFAULT_SKIN, DEFAULT_SKIN_ID } from '../utils/skinHelper';
import { getThemedLogoUrl } from '../utils/logoColorizer';

interface NavbarProps {
  currentUser: User | null;
  activeTab: 'home' | 'periods' | 'admin' | 'history';
  setActiveTab: (tab: 'home' | 'periods' | 'admin' | 'history') => void;
  skins?: AqSkin[];
  systemSkinId?: string;
  userSelectedSkinId?: string;
  onSelectSkin?: (skinId: string | null) => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenFeedback: () => void;
  onLogout: () => void;
  unreadFeedbackCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  activeTab,
  setActiveTab,
  skins = [],
  systemSkinId = DEFAULT_SKIN_ID,
  userSelectedSkinId = '',
  onSelectSkin,
  onOpenAuth,
  onOpenProfile,
  onOpenFeedback,
  onLogout,
  unreadFeedbackCount = 0,
}) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [skinSubmenuOpen, setSkinSubmenuOpen] = useState(false);
  const [logoSrc, setLogoSrc] = useState<string>('/aquiz_logo.png');
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const allSkins: AqSkin[] = [DEFAULT_SKIN, ...skins.filter((s) => s.id !== DEFAULT_SKIN_ID)];

  const hasValidUserSkin =
    Boolean(userSelectedSkinId) &&
    (userSelectedSkinId === DEFAULT_SKIN_ID || skins.some((s) => s.id === userSelectedSkinId));
  const effectiveSkinId = hasValidUserSkin ? userSelectedSkinId : systemSkinId;
  const effectiveSkin =
    effectiveSkinId === DEFAULT_SKIN_ID
      ? DEFAULT_SKIN
      : skins.find((s) => s.id === effectiveSkinId) || DEFAULT_SKIN;
  const effectiveLogoColor =
    effectiveSkin.id === DEFAULT_SKIN_ID
      ? ''
      : (effectiveSkin.tokens?.logo_text_color || effectiveSkin.tokens?.primary || '').trim();

  useEffect(() => {
    let cancelled = false;
    if (!effectiveLogoColor) {
      setLogoSrc('/aquiz_logo.png');
      return;
    }
    getThemedLogoUrl('/aquiz_logo.png', effectiveLogoColor)
      .then((url) => {
        if (!cancelled) setLogoSrc(url);
      })
      .catch(() => {
        if (!cancelled) setLogoSrc('/aquiz_logo.png');
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveLogoColor]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
        setSkinSubmenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setSkinSubmenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  const handleSelectTab = (tab: 'home' | 'periods' | 'admin' | 'history') => {
    setActiveTab(tab);
    setUserMenuOpen(false);
    setSkinSubmenuOpen(false);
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
            className="aq-logo-wrap flex h-10 items-center pr-2 bg-transparent border-0 cursor-pointer select-none transition-opacity hover:opacity-90 shrink-0"
          >
            <img
              src={logoSrc}
              alt="AQuiz Logo"
              className="aq-logo-img block h-10 w-auto max-w-[260px] object-contain"
            />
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
                className={`relative px-4 py-2 rounded-lg text-sm font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  activeTab === 'admin'
                    ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                    : 'aq-nav-link text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span>Hệ thống</span>
                {unreadFeedbackCount > 0 && (
                  <span
                    className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none tabular-nums shadow-xs"
                    title={`${unreadFeedbackCount} tin nhắn liên hệ mới`}
                  >
                    {unreadFeedbackCount > 99 ? '99+' : unreadFeedbackCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* User profile / Auth */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {currentUser ? (
              <div ref={userMenuRef} className="relative flex items-center">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  onClick={() => {
                    setUserMenuOpen((prev) => {
                      const next = !prev;
                      if (!next) setSkinSubmenuOpen(false);
                      return next;
                    });
                  }}
                  className="aq-nav-username flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold text-gray-800 leading-tight transition-colors cursor-pointer"
                >
                  <span className="text-right">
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
                  </span>
                  <span className="relative inline-flex items-center shrink-0">
                    <ChevronDown
                      className={`w-4 h-4 text-gray-500 transition-transform ${
                        userMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                    {currentUser.role === 'admin' && unreadFeedbackCount > 0 && (
                      <span
                        aria-hidden="true"
                        className="md:hidden absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-600 ring-2 ring-white"
                      />
                    )}
                  </span>
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-gray-200 py-1.5 z-50 animate-fadeIn"
                  >
                    {/* Mobile navigation menu items */}
                    <div className="md:hidden px-1.5 space-y-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectTab('home')}
                        className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold transition-colors ${
                          activeTab === 'home'
                            ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                            : 'aq-nav-link text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        Trang chủ
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectTab('periods')}
                        className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold transition-colors ${
                          activeTab === 'periods'
                            ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                            : 'aq-nav-link text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        Kỳ thi
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectTab('history')}
                        className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold transition-colors ${
                          activeTab === 'history'
                            ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                            : 'aq-nav-link text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        Thống kê
                      </button>

                      {currentUser.role === 'admin' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleSelectTab('admin')}
                          className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                            activeTab === 'admin'
                              ? 'aq-nav-link-active bg-red-50 text-[#b22222]'
                              : 'aq-nav-link text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          <span>Hệ thống</span>
                          {unreadFeedbackCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none tabular-nums">
                              {unreadFeedbackCount > 99 ? '99+' : unreadFeedbackCount}
                            </span>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="md:hidden my-1.5 border-t border-gray-100" />

                    {/* Account actions */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setSkinSubmenuOpen(false);
                        onOpenProfile();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-100 flex items-center gap-2.5 transition-colors"
                    >
                      <UserIcon className="w-4 h-4 text-gray-500 shrink-0" />
                      <span>Tài khoản</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setSkinSubmenuOpen(false);
                        onOpenFeedback();
                      }}
                      className="aq-nav-icon-feedback w-full px-3.5 py-2 text-left text-xs sm:text-sm font-semibold text-gray-700 hover:text-[#006837] hover:bg-emerald-50 flex items-center gap-2.5 transition-colors"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>Liên hệ</span>
                    </button>

                    <div>
                      <button
                        type="button"
                        role="menuitem"
                        aria-expanded={skinSubmenuOpen}
                        onClick={() => setSkinSubmenuOpen((prev) => !prev)}
                        className="w-full px-3.5 py-2 text-left text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-100 flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Palette className="w-4 h-4 text-gray-500 shrink-0" />
                          <span>Giao diện</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${
                            skinSubmenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {skinSubmenuOpen && (() => {
                        const hasValidCustomSelection =
                          Boolean(userSelectedSkinId) &&
                          (userSelectedSkinId === DEFAULT_SKIN_ID ||
                            skins.some((s) => s.id === userSelectedSkinId));
                        return (
                          <div className="mx-2 my-1 rounded-lg bg-gray-50 border border-gray-200 py-1 max-h-56 overflow-y-auto">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectSkin?.(null);
                                setSkinSubmenuOpen(false);
                                setUserMenuOpen(false);
                              }}
                              className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 border-b border-gray-200/70 mb-0.5 transition-colors ${
                                !hasValidCustomSelection
                                  ? 'bg-red-50 text-[#b22222] font-bold'
                                  : 'text-gray-700 hover:bg-gray-100 font-medium'
                              }`}
                            >
                              <span className="truncate">Theo hệ thống</span>
                              {!hasValidCustomSelection && (
                                <Check className="w-3.5 h-3.5 text-[#006837] shrink-0" />
                              )}
                            </button>

                            {allSkins.map((skin) => {
                              const isSelected =
                                hasValidCustomSelection && skin.id === userSelectedSkinId;
                              return (
                                <button
                                  key={skin.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectSkin?.(skin.id);
                                    setSkinSubmenuOpen(false);
                                    setUserMenuOpen(false);
                                  }}
                                  className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                                    isSelected
                                      ? 'bg-red-50 text-[#b22222] font-bold'
                                      : 'text-gray-700 hover:bg-gray-100 font-medium'
                                  }`}
                                >
                                  <span className="truncate">{skin.name}</span>
                                  {isSelected && (
                                    <Check className="w-3.5 h-3.5 text-[#006837] shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="my-1 border-t border-gray-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setSkinSubmenuOpen(false);
                        onLogout();
                      }}
                      className="aq-nav-icon-logout w-full px-3.5 py-2 text-left text-xs sm:text-sm font-semibold text-gray-700 hover:text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="aq-nav-auth-btn h-10 whitespace-nowrap bg-[#b22222] hover:bg-[#991b1b] text-white px-3.5 sm:px-5 rounded-lg text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center space-x-1.5 sm:space-x-2 shrink-0"
              >
                <UserIcon className="w-4 h-4" />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
