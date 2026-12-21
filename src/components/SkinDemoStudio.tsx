import React, { useEffect, useMemo, useState, useRef } from 'react';
import { AqSkin } from '../types';
import {
  DEFAULT_SKIN_ID,
  DEFAULT_SKIN_TOKENS,
  SKIN_FIELDS,
  applyPickerColorPreservingAlpha,
  toHexColorInput,
  SkinFieldMeta,
} from '../utils/skinHelper';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Palette,
  RotateCcw,
  Save,
  Undo2,
  X,
  MousePointerClick,
  Sparkles,
} from 'lucide-react';
import { useDialog } from './DialogModal';

export type AppPageTab = 'home' | 'periods' | 'history' | 'practice' | 'admin';

interface SkinDemoStudioProps {
  skin: AqSkin;
  activeSystemSkinId: string;
  currentPageTab: AppPageTab;
  onNavigatePage: (tab: AppPageTab) => void;
  onPreviewChange: (draftSkin: AqSkin) => void;
  onSaveSkin: (updatedSkin: AqSkin, setAsSystemDefault: boolean) => Promise<boolean>;
  onClose: () => void;
}

const PAGE_TABS: Array<{ id: AppPageTab; label: string }> = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'periods', label: 'Kỳ thi' },
  { id: 'history', label: 'Thống kê' },
  { id: 'practice', label: 'Ôn tập' },
  { id: 'admin', label: 'Hệ thống' },
];

const CORRECT_OPTION_KEYS = [
  'correct_option_bg',
  'correct_option_text',
  'correct_option_border',
  'correct_option_badge_bg',
  'correct_option_badge_text',
  'option_hover_bg',
  'primary',
  'primary_50',
  'secondary',
  'secondary_50',
  'text_primary',
  'border_subtle',
];

const buildFieldsFromKeys = (keys: string[]): SkinFieldMeta[] =>
  Array.from(new Set(keys))
    .map((key) => SKIN_FIELDS.find((f) => f.key === key))
    .filter((f): f is SkinFieldMeta => Boolean(f));

export const SkinDemoStudio: React.FC<SkinDemoStudioProps> = ({
  skin,
  activeSystemSkinId,
  currentPageTab,
  onNavigatePage,
  onPreviewChange,
  onSaveSkin,
  onClose,
}) => {
  const { showConfirm } = useDialog();
  const [savedTokens, setSavedTokens] = useState<Record<string, string>>(() => ({
    ...DEFAULT_SKIN_TOKENS,
    ...(skin.tokens || {}),
  }));
  const [draftTokens, setDraftTokens] = useState<Record<string, string>>(() => ({
    ...DEFAULT_SKIN_TOKENS,
    ...(skin.tokens || {}),
  }));
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [dockSide, setDockSide] = useState<'right' | 'left'>('right');
  const [setAsDefaultOnSave, setSetAsDefaultOnSave] = useState(
    () => skin.id === activeSystemSkinId
  );
  const [isSaving, setIsSaving] = useState(false);
  const [studioStatus, setStudioStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);

  // Click & Edit inspection state (default active for instant click-and-edit)
  const [inspectMode, setInspectMode] = useState(true);
  const [inspectedElementMeta, setInspectedElementMeta] = useState<{
    title: string;
    tagName: string;
    className: string;
    matchedFields: SkinFieldMeta[];
  } | null>(() => {
    // Default inspection target: surface background & primary brand color
    const defaultFields = SKIN_FIELDS.filter((f) =>
      ['surface_bg', 'page_bg', 'primary', 'secondary', 'text_primary', 'border_subtle'].includes(f.key)
    );
    return {
      title: 'Khu vực chung trên trang',
      tagName: 'div',
      className: 'aq-page-wrapper',
      matchedFields: defaultFields,
    };
  });

  const highlightOverlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const nextBase = { ...DEFAULT_SKIN_TOKENS, ...(skin.tokens || {}) };
    setSavedTokens(nextBase);
    setDraftTokens(nextBase);
    setSetAsDefaultOnSave(skin.id === activeSystemSkinId);
    setStudioStatus(null);
  }, [skin.id]);

  // Click & Edit global event listener on main document
  useEffect(() => {
    if (!inspectMode) {
      if (highlightOverlayRef.current) {
        highlightOverlayRef.current.style.display = 'none';
      }
      return;
    }

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest('.aq-demo-studio') ||
        target.closest('aside') ||
        target.tagName === 'HTML' ||
        target.tagName === 'BODY'
      ) {
        if (highlightOverlayRef.current) {
          highlightOverlayRef.current.style.display = 'none';
        }
        return;
      }

      const rect = target.getBoundingClientRect();
      if (highlightOverlayRef.current) {
        highlightOverlayRef.current.style.display = 'block';
        highlightOverlayRef.current.style.top = `${window.scrollY + rect.top}px`;
        highlightOverlayRef.current.style.left = `${window.scrollX + rect.left}px`;
        highlightOverlayRef.current.style.width = `${rect.width}px`;
        highlightOverlayRef.current.style.height = `${rect.height}px`;
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest('.aq-demo-studio') ||
        target.closest('aside') ||
        target.tagName === 'HTML' ||
        target.tagName === 'BODY'
      ) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const tagName = target.tagName.toLowerCase();
      const className =
        typeof target.className === 'string'
          ? target.className
          : target.getAttribute('class') || '';
      const textContent = (target.textContent || '').trim().slice(0, 40);

      // Gather ALL relevant color tokens for the clicked region (most specific targets first)
      const matchedKeys: string[] = [];
      let customTitle: string | null = null;

      if (target.closest('.aq-hero-stat')) {
        customTitle = 'Nút thống kê Hero Banner (Nghiệp vụ / Câu hỏi)';
        matchedKeys.push(
          'hero_stats_text',
          'hero_stats_bg',
          'hero_stats_border',
          'hero_start',
          'hero_mid',
          'hero_end',
          'hero_text',
          'hero_subtitle',
          'hero_border'
        );
      } else if (target.closest('.aq-correct-option') || target.closest('.aq-exam-option')) {
        customTitle = 'Đáp án đúng khi tự động đổi màu (Ôn tập)';
        matchedKeys.push(...CORRECT_OPTION_KEYS);
      } else if (tagName === 'button' || target.closest('button')) {
        matchedKeys.push(
          'btn_primary_text',
          'btn_secondary_text',
          'btn_outline_bg',
          'btn_outline_text',
          'btn_outline_border',
          'primary',
          'primary_hover',
          'secondary',
          'secondary_hover',
          'radius_button',
          'nav_auth_btn_bg',
          'nav_auth_btn_text'
        );
      } else if (tagName === 'table' || tagName === 'tr' || tagName === 'th' || tagName === 'td') {
        matchedKeys.push(
          'row_bg',
          'row_alt_bg',
          'row_hover_bg',
          'row_text_color',
          'row_border_color',
          'table_header_bg',
          'table_header_text'
        );
      } else if (
        className.includes('hero') ||
        target.closest('.aq-hero-banner') ||
        className.includes('bg-gradient')
      ) {
        matchedKeys.push(
          'hero_stats_text',
          'hero_stats_bg',
          'hero_stats_border',
          'hero_start',
          'hero_mid',
          'hero_end',
          'hero_text',
          'hero_subtitle',
          'hero_border',
          'hero_wave_1',
          'hero_wave_2',
          'hero_wave_3'
        );
      } else if (className.includes('nav') || target.closest('header')) {
        matchedKeys.push(
          'header_bg',
          'header_border',
          'nav_link_text',
          'nav_link_active_bg',
          'nav_link_active_text',
          'nav_username_color',
          'nav_auth_btn_bg',
          'nav_auth_btn_text',
          'logo_text_color'
        );
      } else if (
        className.includes('card') ||
        target.closest('.aq-subject-card') ||
        target.closest('.aq-mock-card')
      ) {
        matchedKeys.push(
          'subject_card_bg',
          'subject_card_border',
          'subject_badge_bg',
          'subject_badge_text',
          'subject_title_color',
          'subject_title_hover_color',
          'card_hover_bg',
          'card_hover_border',
          'radius_card'
        );
      } else if (target.closest('.aq-exam-room')) {
        matchedKeys.push(
          ...CORRECT_OPTION_KEYS,
          'surface_bg',
          'page_bg',
          'text_secondary',
          'border_strong'
        );
      } else {
        // Universal region fallback: show all primary text, surface bg, page bg, border, and secondary color tokens
        matchedKeys.push(
          'primary',
          'secondary',
          'text_primary',
          'text_secondary',
          'text_muted',
          'surface_bg',
          'page_bg',
          'subtle_bg',
          'border_subtle',
          'border_strong',
          'warning_bg',
          'warning_text'
        );
      }

      const matchedFields = buildFieldsFromKeys(matchedKeys);

      setInspectedElementMeta({
        title: customTitle || (textContent ? `Khu vực: "${textContent}"` : `Thẻ <${tagName}>`),
        tagName,
        className,
        matchedFields,
      });

      if (highlightOverlayRef.current) {
        highlightOverlayRef.current.style.display = 'none';
      }
    };

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('click', handleClick, true);
    };
  }, [inspectMode]);

  const modifiedKeys = useMemo(() => {
    const set = new Set<string>();
    for (const f of SKIN_FIELDS) {
      if ((draftTokens[f.key] || '') !== (savedTokens[f.key] || '')) {
        set.add(f.key);
      }
    }
    return set;
  }, [draftTokens, savedTokens]);

  const factoryDiffKeys = useMemo(() => {
    const set = new Set<string>();
    for (const f of SKIN_FIELDS) {
      if ((draftTokens[f.key] || '') !== f.defaultValue) {
        set.add(f.key);
      }
    }
    return set;
  }, [draftTokens]);

  const isDirty = modifiedKeys.size > 0;

  const updateDraftToken = (key: string, value: string) => {
    const nextTokens = { ...draftTokens, [key]: value };
    setDraftTokens(nextTokens);
    setStudioStatus(null);
    onPreviewChange({
      ...skin,
      tokens: nextTokens,
    });
  };

  const handleRevertToSaved = () => {
    const reverted = { ...savedTokens };
    setDraftTokens(reverted);
    onPreviewChange({
      ...skin,
      tokens: reverted,
    });
    setStudioStatus({
      type: 'success',
      text: 'Đã hoàn tác về cấu hình đã lưu gần nhất của giao diện.',
    });
  };

  const handleResetToFactory = async () => {
    if (factoryDiffKeys.size === 0) {
      setStudioStatus({
        type: 'success',
        text: 'Tất cả thông số đã đang ở mức mặc định gốc của AQuiz.',
      });
      return;
    }
    const confirmed = await showConfirm({
      title: 'Reset toàn bộ màu về gốc?',
      message:
        'Toàn bộ màu sắc, nút bấm, màu chữ, màu khung và màu nền trong bản xem thử sẽ trở về mặc định gốc của AQuiz. Bạn vẫn cần bấm "Lưu lên hệ thống" nếu muốn lưu thay đổi.',
      confirmLabel: 'Reset về gốc',
      cancelLabel: 'Hủy',
      tone: 'warning',
    });
    if (!confirmed) return;

    const resetTokens = { ...DEFAULT_SKIN_TOKENS };
    setDraftTokens(resetTokens);
    onPreviewChange({
      ...skin,
      tokens: resetTokens,
    });
    setStudioStatus({
      type: 'warning',
      text: 'Đã reset toàn bộ màu về mặc định gốc (bản xem thử). Bấm "Lưu lên hệ thống" để lưu thay đổi.',
    });
  };

  const handleSaveToSystem = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setStudioStatus(null);

    const updatedSkin: AqSkin = {
      ...skin,
      tokens: { ...draftTokens },
      updatedAt: new Date().toISOString(),
    };

    try {
      const synced = await onSaveSkin(updatedSkin, setAsDefaultOnSave);
      setSavedTokens({ ...draftTokens });
      setStudioStatus({
        type: synced ? 'success' : 'warning',
        text: synced
          ? `Đã lưu cấu hình giao diện "${updatedSkin.name}" lên hệ thống thành công.`
          : `Đã lưu cấu hình giao diện trên trình duyệt này (chưa đồng bộ Firestore).`,
      });
    } catch {
      setStudioStatus({
        type: 'error',
        text: 'Không thể lưu cấu hình giao diện. Vui lòng thử lại.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAttemptClose = async () => {
    if (isDirty) {
      const confirmDiscard = await showConfirm({
        title: 'Thoát chế độ Demo?',
        message: `Bạn có ${modifiedKeys.size} thay đổi màu sắc chưa lưu. Nếu thoát ngay, các chỉnh sửa chưa lưu sẽ bị hủy.`,
        confirmLabel: 'Thoát Demo',
        cancelLabel: 'Ở lại',
        tone: 'warning',
      });
      if (!confirmDiscard) return;
    }
    onClose();
  };

  if (isCollapsed) {
    return (
      <div className="aq-demo-studio fixed bottom-4 right-4 left-4 sm:left-auto z-[60] flex justify-end pointer-events-none">
        <div className="pointer-events-auto bg-white border border-gray-300 shadow-2xl rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center gap-2 max-w-full">
          <div className="flex items-center gap-2 pr-2 border-r border-gray-200 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-red-50 text-[#b22222] flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-black text-gray-900 truncate max-w-[140px]">
                Demo: {skin.name}
              </div>
              <div className="text-[10px] text-gray-500">
                {isDirty ? `${modifiedKeys.size} mục đã sửa` : 'Đang xem toàn trang'}
              </div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-1 pr-2 border-r border-gray-200">
            {PAGE_TABS.map((pt) => (
              <button
                key={pt.id}
                type="button"
                onClick={() => onNavigatePage(pt.id)}
                className={`aq-demo-btn px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  currentPageTab === pt.id
                    ? 'bg-red-50 text-[#b22222] border border-red-200'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {pt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(false)}
            className="aq-demo-btn px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center gap-1 transition-colors"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Sửa màu</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSaveToSystem()}
            disabled={isSaving}
            className="aq-demo-btn aq-demo-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition-colors disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Đang lưu...' : 'Lưu lên hệ thống'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleAttemptClose()}
            className="aq-demo-btn p-1.5 rounded-xl border border-gray-200 hover:bg-gray-100 text-gray-600 transition-colors"
            title="Thoát Demo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Absolute highlight overlay for Click & Edit mode */}
      <div
        ref={highlightOverlayRef}
        style={{ display: 'none' }}
        className="fixed z-[70] pointer-events-none border-2 border-[#b22222] bg-[#b22222]/10 rounded transition-all duration-75 shadow-lg"
      />

      <aside
        aria-label="Trình Demo và Chỉnh sửa Giao diện"
        className={`aq-demo-studio fixed bottom-0 ${
          dockSide === 'left' ? 'left-0 sm:border-r' : 'right-0 sm:border-l'
        } top-auto sm:top-16 h-[74vh] sm:h-[calc(100vh-4rem)] w-full sm:w-[410px] lg:w-[430px] z-[60] bg-white border-t sm:border-t-0 border-gray-200 shadow-2xl flex flex-col animate-fadeIn`}
      >
        {/* Top Studio Header */}
        <div
          className="px-4 py-3 flex items-center justify-between gap-2 text-white shrink-0"
          style={{
            backgroundImage: 'linear-gradient(to right, #8b0000, #b22222, #991b1b)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-black truncate">
                  Demo: {skin.name}
                </span>
                {isDirty && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-300 text-gray-900 text-[10px] font-black shrink-0">
                    +{modifiedKeys.size}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-white/80 truncate font-mono">
                {skin.id === DEFAULT_SKIN_ID ? 'skin.aq' : `${skin.id}.aq`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setDockSide((prev) => (prev === 'right' ? 'left' : 'right'))}
              className="aq-demo-btn hidden sm:inline-flex p-1.5 rounded-lg bg-black/15 hover:bg-black/25 text-white transition-colors"
              title={dockSide === 'right' ? 'Chuyển bảng sang bên trái' : 'Chuyển bảng sang bên phải'}
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="aq-demo-btn px-2 py-1 rounded-lg bg-black/15 hover:bg-black/25 text-white text-[11px] font-bold flex items-center gap-1 transition-colors"
              title="Thu gọn để xem toàn màn hình"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Thu gọn</span>
            </button>
            <button
              type="button"
              onClick={() => void handleAttemptClose()}
              className="aq-demo-btn p-1.5 rounded-lg bg-black/15 hover:bg-black/25 text-white transition-colors"
              title="Thoát chế độ Demo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Live Page Switcher */}
        <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 shrink-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wide">
              Xem thử trang
            </span>
            <span className="text-[10px] text-gray-500">
              Cập nhật trực tiếp trên trang web
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {PAGE_TABS.map((pt) => {
              const active = currentPageTab === pt.id;
              return (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => {
                    onNavigatePage(pt.id);
                    if (pt.id === 'practice') {
                      setInspectedElementMeta({
                        title: 'Đáp án đúng khi tự động đổi màu (Ôn tập)',
                        tagName: 'button',
                        className: 'aq-exam-option aq-correct-option',
                        matchedFields: buildFieldsFromKeys(CORRECT_OPTION_KEYS),
                      });
                    }
                  }}
                  className={`aq-demo-btn py-1.5 px-1 rounded-lg text-[11px] font-bold border transition-colors truncate ${
                    active
                      ? 'bg-red-50 text-[#b22222] border-red-200 shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {pt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Click & Edit Inspector Trigger Banner */}
        <div className="px-4 py-2 bg-red-50/70 border-b border-red-100 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setInspectMode((prev) => !prev)}
            className={`aq-demo-btn flex-1 py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs ${
              inspectMode
                ? 'bg-[#b22222] text-white'
                : 'bg-white hover:bg-red-50 text-[#b22222] border border-[#b22222]/40'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5" />
            <span>{inspectMode ? 'Đang bật chế độ Click & Edit (Click khu vực bất kỳ)' : 'Bật Click & Edit'}</span>
          </button>
        </div>

        {/* Scrollable Click & Edit Token Fields */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 bg-gray-50/60">
          {studioStatus && (
            <div
              className={`p-2.5 rounded-xl border text-xs font-medium flex items-start gap-2 ${
                studioStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-[#006837]'
                  : studioStatus.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-red-50 border-red-200 text-[#b22222]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{studioStatus.text}</span>
            </div>
          )}

          {/* Inspected Element Focused Panel */}
          {inspectedElementMeta ? (
            <div className="bg-red-50/90 border border-red-200 rounded-2xl p-4 space-y-3 shadow-xs animate-fadeIn">
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-red-200">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-xl bg-[#b22222] text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs font-black text-gray-900 truncate">
                      {inspectedElementMeta.title}
                    </h4>
                    <p className="text-[10px] text-gray-500 truncate font-mono">
                      &lt;{inspectedElementMeta.tagName}&gt; • Click khu vực khác trên trang để đổi
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedElementMeta(null)}
                  className="text-gray-400 hover:text-gray-700 p-1 bg-white rounded-lg border border-red-200"
                  title="Đóng khu vực đang chọn"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-black text-[#b22222] uppercase tracking-wide">
                  Thông số màu sắc của khu vực ({inspectedElementMeta.matchedFields.length}):
                </div>
                {inspectedElementMeta.matchedFields.length === 0 ? (
                  <p className="text-xs text-gray-600 italic">Không tìm thấy thuộc tính màu chuyên biệt.</p>
                ) : (
                  inspectedElementMeta.matchedFields.map((field) => {
                    const currentVal = draftTokens[field.key] ?? field.defaultValue;
                    const savedVal = savedTokens[field.key] ?? field.defaultValue;
                    const isChangedFromSaved = currentVal !== savedVal;
                    const isChangedFromFactory = currentVal !== field.defaultValue;

                    return (
                      <div
                        key={field.key}
                        className={`bg-white rounded-xl border p-3 space-y-1.5 shadow-xs ${
                          isChangedFromSaved ? 'border-amber-300 bg-amber-50/10' : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-gray-900 leading-snug">
                              {field.label}
                            </div>
                            <div className="text-[10px] font-mono text-gray-400 truncate">
                              {field.key}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {isChangedFromSaved && (
                              <button
                                type="button"
                                onClick={() => updateDraftToken(field.key, savedVal)}
                                className="aq-demo-btn p-1 rounded-md text-amber-700 hover:bg-amber-100 transition-colors"
                                title={`Hoàn tác về giá trị đã lưu (${savedVal})`}
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isChangedFromFactory && (
                              <button
                                type="button"
                                onClick={() => updateDraftToken(field.key, field.defaultValue)}
                                className="aq-demo-btn p-1 rounded-md text-gray-500 hover:text-[#b22222] hover:bg-red-50 transition-colors"
                                title={`Reset về màu gốc (${field.defaultValue})`}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {field.kind === 'color' && (
                            <label
                              className="relative w-9 h-8 rounded-lg border border-gray-300 overflow-hidden shrink-0 cursor-pointer shadow-xs"
                              style={{ backgroundColor: currentVal }}
                              title="Chọn màu trực quan"
                            >
                              <input
                                type="color"
                                value={toHexColorInput(currentVal, toHexColorInput(field.defaultValue))}
                                onChange={(e) =>
                                  updateDraftToken(
                                    field.key,
                                    applyPickerColorPreservingAlpha(e.target.value, currentVal)
                                  )
                                }
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </label>
                          )}
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => updateDraftToken(field.key, e.target.value)}
                            spellCheck={false}
                            className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono text-gray-900 bg-gray-50 border border-gray-300 rounded-lg focus:bg-white focus:border-[#b22222] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="bg-red-50/70 border border-red-200 rounded-2xl p-5 text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-[#b22222]/10 text-[#b22222] flex items-center justify-center mx-auto">
                <MousePointerClick className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-gray-900">
                Chọn khu vực để chỉnh sửa màu sắc
              </p>
              <p className="text-xs text-gray-600 leading-relaxed">
                Hãy click vào bất kỳ menu, banner, nút bấm, dòng bảng hoặc thẻ nội dung nào trên trang xem trước bên trái để hiện đầy đủ thông số màu chữ, màu nền và đường viền của khu vực đó.
              </p>
            </div>
          )}
        </div>

        {/* Bottom Sticky Actions: Hoàn tác / Reset gốc / Lưu & Xuất file */}
        <div className="p-3.5 border-t border-gray-200 bg-white shrink-0 space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={setAsDefaultOnSave}
              onChange={(e) => setSetAsDefaultOnSave(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#b22222] rounded"
            />
            <span>Đặt làm giao diện mặc định hệ thống khi lưu</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRevertToSaved}
              disabled={!isDirty || isSaving}
              className="aq-demo-btn px-3 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 text-xs font-bold flex items-center gap-1 transition-colors disabled:opacity-40"
              title="Hoàn tác các thay đổi chưa lưu"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Hoàn tác</span>
            </button>

            <button
              type="button"
              onClick={() => void handleResetToFactory()}
              disabled={isSaving || factoryDiffKeys.size === 0}
              className="aq-demo-btn px-3 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 text-xs font-bold flex items-center gap-1 transition-colors disabled:opacity-40"
              title="Reset toàn bộ về mặc định gốc của AQuiz"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveToSystem()}
              disabled={isSaving}
              className="aq-demo-btn aq-demo-btn-primary flex-1 py-2 px-3 rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <span>Đang lưu...</span>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Lưu lên hệ thống</span>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
