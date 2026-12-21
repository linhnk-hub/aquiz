import { AqSkin } from '../types';

export const DEFAULT_SKIN_ID = 'default_aquiz';

export type SkinFilterGroup = 'row' | 'button' | 'text' | 'border' | 'bg';

export interface SkinFieldMeta {
  key: string;
  section: string;
  label: string;
  cssVar: string;
  kind: 'color' | 'length' | 'font' | 'shadow' | 'filter' | 'time' | 'number';
  defaultValue: string;
  groups?: SkinFilterGroup[];
}

export interface SkinSectionMeta {
  id: string;
  title: string;
  description: string;
}

export const SKIN_SECTIONS: SkinSectionMeta[] = [
  {
    id: 'mau_thuong_hieu',
    title: 'Màu thương hiệu chính (mặc định: Đỏ Agribank)',
    description: 'Áp dụng cho nút chính, tiêu đề nhấn, tab đang chọn, viền focus và đường viền nổi bật.',
  },
  {
    id: 'mau_phu',
    title: 'Màu phụ (mặc định: Xanh lá Agribank)',
    description: 'Áp dụng cho nút Nộp bài, kết quả Đạt, đáp án đúng và các nhãn trạng thái tích cực.',
  },
  {
    id: 'nen_va_be_mat',
    title: 'Nền trang & bề mặt thẻ',
    description: 'Áp dụng cho nền toàn trang, thẻ nội dung, header, footer và nền phụ.',
  },
  {
    id: 'chu_va_vien',
    title: 'Chữ & đường viền',
    description: 'Áp dụng cho chữ chính, chữ phụ, chú thích và đường viền khung.',
  },
  {
    id: 'topmenu_va_icon',
    title: 'Thanh menu trên (Topmenu) & toàn bộ icon trên Topmenu',
    description: 'Tùy chỉnh nền, viền, màu nút điều hướng, màu chữ tên tài khoản, logo và các icon Menu / Liên hệ / Đăng xuất / Đăng nhập.',
  },
  {
    id: 'hieu_ung_re_chuot',
    title: 'Hiệu ứng rê chuột (Hover)',
    description: 'Tùy chỉnh màu nền, chữ, viền, đổ bóng, độ nổi và tốc độ chuyển động khi rê chuột vào menu, icon, nút bấm, thẻ nghiệp vụ và bảng.',
  },
  {
    id: 'banner_hero',
    title: 'Banner đầu trang (HeroBanner)',
    description: 'Áp dụng cho dải màu chuyển sắc, chữ tiêu đề và 3 lớp sóng đồ họa của banner.',
  },
  {
    id: 'khung_thi_thu',
    title: 'Khung Thi thử trên Trang chủ',
    description: 'Áp dụng cho nền chuyển sắc, đường viền và nhãn THI THỬ.',
  },
  {
    id: 'the_nghiep_vu',
    title: 'Thẻ môn nghiệp vụ & nhãn góc số câu hỏi',
    description: 'Áp dụng cho nền thẻ, viền, nhãn đợt ôn, tiêu đề môn và nhãn chéo góc dưới bên phải trong Danh sách nghiệp vụ.',
  },
  {
    id: 'hop_thoai',
    title: 'Hộp thoại vào ôn tập & thi thử',
    description: 'Áp dụng cho phần đầu chuyển sắc, nhãn tiêu đề và nút đóng của bảng vào ôn tập và bảng vào thi thử.',
  },
  {
    id: 'nut_bam',
    title: 'Nút bấm & màu nút bấm',
    description: 'Áp dụng cho màu chữ nút chính, nút phụ và nền/chữ/viền các nút bấm phụ.',
  },
  {
    id: 'mau_tung_dong',
    title: 'Màu sắc từng dòng & bảng dữ liệu',
    description: 'Áp dụng cho nền từng dòng, dòng xen kẽ, dòng rê chuột, chữ trong dòng, đường kẻ ngăn dòng và đầu bảng.',
  },
  {
    id: 'thanh_cuon',
    title: 'Thanh cuộn trang (Scrollbar)',
    description: 'Áp dụng cho độ rộng, độ bo tròn, nền rãnh và màu thanh kéo khi bình thường, rê chuột và nhấn giữ.',
  },
  {
    id: 'trang_thai',
    title: 'Màu cảnh báo & thông báo',
    description: 'Áp dụng cho câu hỏi đánh dấu xem lại, cảnh báo bài làm chưa hoàn thành và thông báo lỗi.',
  },
  {
    id: 'logo_va_tieu_de',
    title: 'Logo & vùng chọn văn bản',
    description: 'Áp dụng cho chữ Quiz cạnh logo và màu nền/chữ khi bôi đen văn bản.',
  },
  {
    id: 'dap_an_dung',
    title: 'Đáp án đúng khi tự động đổi màu trong phần ôn tập',
    description: 'Áp dụng cho màu nền, viền, màu chữ và nhãn chữ cái của câu trả lời đúng khi bật tính năng tự động đổi màu đáp án đúng.',
  },
  {
    id: 'font_va_bo_goc',
    title: 'Phông chữ & độ bo góc',
    description: 'Áp dụng cho font chữ mặc định và bo tròn góc thẻ, nút bấm, ô nhập liệu.',
  },
];

export const SKIN_FIELDS: SkinFieldMeta[] = [
  // Màu thương hiệu chính
  { key: 'primary', section: 'mau_thuong_hieu', label: 'Màu chính', cssVar: '--aq-primary', kind: 'color', defaultValue: '#b22222' },
  { key: 'primary_hover', section: 'mau_thuong_hieu', label: 'Màu chính khi rê chuột', cssVar: '--aq-primary-hover', kind: 'color', defaultValue: '#991b1b' },
  { key: 'primary_dark', section: 'mau_thuong_hieu', label: 'Màu chính đậm', cssVar: '--aq-primary-dark', kind: 'color', defaultValue: '#8b0000' },
  { key: 'primary_50', section: 'mau_thuong_hieu', label: 'Nền nhạt 50 (tab chọn, khung nhấn)', cssVar: '--aq-primary-50', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'primary_100', section: 'mau_thuong_hieu', label: 'Nền nhạt 100 (badge, viền thẻ)', cssVar: '--aq-primary-100', kind: 'color', defaultValue: '#fee2e2' },
  { key: 'primary_200', section: 'mau_thuong_hieu', label: 'Viền nhạt 200', cssVar: '--aq-primary-200', kind: 'color', defaultValue: '#fecaca' },
  { key: 'primary_300', section: 'mau_thuong_hieu', label: 'Viền nhấn 300', cssVar: '--aq-primary-300', kind: 'color', defaultValue: '#fca5a5' },
  { key: 'primary_500', section: 'mau_thuong_hieu', label: 'Đỏ trung bình 500', cssVar: '--aq-primary-500', kind: 'color', defaultValue: '#ef4444' },
  { key: 'primary_600', section: 'mau_thuong_hieu', label: 'Đỏ đậm 600 (hover xóa)', cssVar: '--aq-primary-600', kind: 'color', defaultValue: '#dc2626' },
  { key: 'primary_700', section: 'mau_thuong_hieu', label: 'Đỏ rất đậm 700', cssVar: '--aq-primary-700', kind: 'color', defaultValue: '#b91c1c' },

  // Màu phụ
  { key: 'secondary', section: 'mau_phu', label: 'Màu phụ', cssVar: '--aq-secondary', kind: 'color', defaultValue: '#006837' },
  { key: 'secondary_hover', section: 'mau_phu', label: 'Màu phụ khi rê chuột', cssVar: '--aq-secondary-hover', kind: 'color', defaultValue: '#00522b' },
  { key: 'secondary_50', section: 'mau_phu', label: 'Nền phụ nhạt 50', cssVar: '--aq-secondary-50', kind: 'color', defaultValue: '#ecfdf5' },
  { key: 'secondary_100', section: 'mau_phu', label: 'Nền phụ nhạt 100', cssVar: '--aq-secondary-100', kind: 'color', defaultValue: '#d1fae5' },
  { key: 'secondary_200', section: 'mau_phu', label: 'Viền phụ 200', cssVar: '--aq-secondary-200', kind: 'color', defaultValue: '#a7f3d0' },
  { key: 'secondary_300', section: 'mau_phu', label: 'Viền phụ nhấn 300', cssVar: '--aq-secondary-300', kind: 'color', defaultValue: '#6ee7b7' },
  { key: 'secondary_500', section: 'mau_phu', label: 'Màu phụ trung bình 500', cssVar: '--aq-secondary-500', kind: 'color', defaultValue: '#10b981' },
  { key: 'secondary_600', section: 'mau_phu', label: 'Màu phụ 600', cssVar: '--aq-secondary-600', kind: 'color', defaultValue: '#059669' },
  { key: 'secondary_700', section: 'mau_phu', label: 'Màu phụ 700', cssVar: '--aq-secondary-700', kind: 'color', defaultValue: '#047857' },
  { key: 'secondary_800', section: 'mau_phu', label: 'Màu phụ đậm 800', cssVar: '--aq-secondary-800', kind: 'color', defaultValue: '#065f46' },

  // Nền & bề mặt
  { key: 'page_bg', section: 'nen_va_be_mat', label: 'Nền toàn trang', cssVar: '--aq-bg-page', kind: 'color', defaultValue: '#f9fafb' },
  { key: 'surface_bg', section: 'nen_va_be_mat', label: 'Nền thẻ / khung / popup', cssVar: '--aq-bg-surface', kind: 'color', defaultValue: '#ffffff' },
  { key: 'subtle_bg', section: 'nen_va_be_mat', label: 'Nền phụ (nút xám, ô thông tin)', cssVar: '--aq-bg-subtle', kind: 'color', defaultValue: '#f3f4f6' },
  { key: 'header_bg', section: 'nen_va_be_mat', label: 'Nền thanh menu trên (Header)', cssVar: '--aq-bg-header', kind: 'color', defaultValue: '#ffffff' },
  { key: 'footer_bg', section: 'nen_va_be_mat', label: 'Nền chân trang (Footer)', cssVar: '--aq-bg-footer', kind: 'color', defaultValue: '#ffffff' },

  // Chữ & viền
  { key: 'text_primary', section: 'chu_va_vien', label: 'Màu chữ chính', cssVar: '--aq-text-primary', kind: 'color', defaultValue: '#111827' },
  { key: 'text_secondary', section: 'chu_va_vien', label: 'Màu chữ phụ', cssVar: '--aq-text-secondary', kind: 'color', defaultValue: '#374151' },
  { key: 'text_muted', section: 'chu_va_vien', label: 'Màu chữ mờ', cssVar: '--aq-text-muted', kind: 'color', defaultValue: '#6b7280' },
  { key: 'text_subtle', section: 'chu_va_vien', label: 'Màu chữ rất nhạt / placeholder', cssVar: '--aq-text-subtle', kind: 'color', defaultValue: '#9ca3af' },
  { key: 'border_light', section: 'chu_va_vien', label: 'Đường kẻ rất nhạt', cssVar: '--aq-border-light', kind: 'color', defaultValue: '#f3f4f6' },
  { key: 'border_subtle', section: 'chu_va_vien', label: 'Đường viền khung mặc định', cssVar: '--aq-border-subtle', kind: 'color', defaultValue: '#e5e7eb' },
  { key: 'border_strong', section: 'chu_va_vien', label: 'Đường viền ô nhập / nút phụ', cssVar: '--aq-border-strong', kind: 'color', defaultValue: '#d1d5db' },

  // Topmenu & toàn bộ icon trên Topmenu
  { key: 'header_border', section: 'topmenu_va_icon', label: 'Viền dưới thanh menu trên', cssVar: '--aq-header-border', kind: 'color', defaultValue: '#fee2e2' },
  { key: 'nav_divider_color', section: 'topmenu_va_icon', label: 'Đường gạch dọc phân cách tên tài khoản', cssVar: '--aq-nav-divider', kind: 'color', defaultValue: '#e5e7eb' },
  { key: 'nav_link_text', section: 'topmenu_va_icon', label: 'Màu chữ mục menu chưa chọn (Trang chủ / Kỳ thi / Thống kê / Hệ thống)', cssVar: '--aq-nav-link-text', kind: 'color', defaultValue: '#374151' },
  { key: 'nav_link_active_bg', section: 'topmenu_va_icon', label: 'Nền mục menu đang chọn', cssVar: '--aq-nav-link-active-bg', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'nav_link_active_text', section: 'topmenu_va_icon', label: 'Chữ mục menu đang chọn', cssVar: '--aq-nav-link-active-text', kind: 'color', defaultValue: '#b22222' },
  { key: 'nav_username_color', section: 'topmenu_va_icon', label: 'Màu tên tài khoản trên Topmenu', cssVar: '--aq-nav-username', kind: 'color', defaultValue: '#1f2937' },
  { key: 'nav_icon_size', section: 'topmenu_va_icon', label: 'Kích thước icon trên Topmenu (Liên hệ / Đăng xuất / Đăng nhập)', cssVar: '--aq-nav-icon-size', kind: 'length', defaultValue: '16px' },
  { key: 'nav_menu_icon_size', section: 'topmenu_va_icon', label: 'Kích thước icon Menu 3 gạch trên điện thoại', cssVar: '--aq-nav-menu-icon-size', kind: 'length', defaultValue: '20px' },
  { key: 'nav_menu_icon_color', section: 'topmenu_va_icon', label: 'Màu icon Menu 3 gạch (Menu / X)', cssVar: '--aq-nav-menu-icon', kind: 'color', defaultValue: '#374151' },
  { key: 'nav_menu_icon_border', section: 'topmenu_va_icon', label: 'Viền nút Menu 3 gạch', cssVar: '--aq-nav-menu-border', kind: 'color', defaultValue: '#e5e7eb' },
  { key: 'nav_feedback_icon_color', section: 'topmenu_va_icon', label: 'Màu icon Liên hệ (bong bóng chat)', cssVar: '--aq-nav-feedback-icon', kind: 'color', defaultValue: '#6b7280' },
  { key: 'nav_logout_icon_color', section: 'topmenu_va_icon', label: 'Màu icon Đăng xuất', cssVar: '--aq-nav-logout-icon', kind: 'color', defaultValue: '#6b7280' },
  { key: 'nav_auth_btn_bg', section: 'topmenu_va_icon', label: 'Nền nút Đăng nhập / Đăng ký', cssVar: '--aq-nav-auth-bg', kind: 'color', defaultValue: '#b22222' },
  { key: 'nav_auth_btn_text', section: 'topmenu_va_icon', label: 'Màu chữ và icon nút Đăng nhập / Đăng ký', cssVar: '--aq-nav-auth-text', kind: 'color', defaultValue: '#ffffff' },
  { key: 'logo_icon_size', section: 'topmenu_va_icon', label: 'Kích thước ảnh icon Logo chữ A', cssVar: '--aq-logo-icon-size', kind: 'length', defaultValue: '28px' },
  { key: 'logo_icon_filter', section: 'topmenu_va_icon', label: 'Bộ lọc màu ảnh icon Logo (vd: none, brightness(1.1), hue-rotate(180deg))', cssVar: '--aq-logo-icon-filter', kind: 'filter', defaultValue: 'none' },

  // Hiệu ứng rê chuột (Hover)
  { key: 'transition_duration', section: 'hieu_ung_re_chuot', label: 'Tốc độ hiệu ứng chuyển màu / rê chuột', cssVar: '--aq-transition-duration', kind: 'time', defaultValue: '150ms' },
  { key: 'nav_link_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền mục menu Topmenu khi rê chuột', cssVar: '--aq-nav-link-hover-bg', kind: 'color', defaultValue: '#f3f4f6' },
  { key: 'nav_link_hover_text', section: 'hieu_ung_re_chuot', label: 'Chữ mục menu Topmenu khi rê chuột', cssVar: '--aq-nav-link-hover-text', kind: 'color', defaultValue: '#374151' },
  { key: 'nav_username_hover_color', section: 'hieu_ung_re_chuot', label: 'Màu tên tài khoản khi rê chuột', cssVar: '--aq-nav-username-hover', kind: 'color', defaultValue: '#1f2937' },
  { key: 'nav_menu_icon_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền nút Menu 3 gạch khi rê chuột', cssVar: '--aq-nav-menu-hover-bg', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'nav_menu_icon_hover_color', section: 'hieu_ung_re_chuot', label: 'Màu icon Menu 3 gạch khi rê chuột', cssVar: '--aq-nav-menu-hover-color', kind: 'color', defaultValue: '#b22222' },
  { key: 'nav_feedback_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền icon Liên hệ khi rê chuột', cssVar: '--aq-nav-feedback-hover-bg', kind: 'color', defaultValue: '#ecfdf5' },
  { key: 'nav_feedback_hover_color', section: 'hieu_ung_re_chuot', label: 'Màu icon Liên hệ khi rê chuột', cssVar: '--aq-nav-feedback-hover-color', kind: 'color', defaultValue: '#006837' },
  { key: 'nav_logout_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền icon Đăng xuất khi rê chuột', cssVar: '--aq-nav-logout-hover-bg', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'nav_logout_hover_color', section: 'hieu_ung_re_chuot', label: 'Màu icon Đăng xuất khi rê chuột', cssVar: '--aq-nav-logout-hover-color', kind: 'color', defaultValue: '#dc2626' },
  { key: 'nav_auth_btn_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền nút Đăng nhập / Đăng ký khi rê chuột', cssVar: '--aq-nav-auth-hover-bg', kind: 'color', defaultValue: '#991b1b' },
  { key: 'logo_hover_opacity', section: 'hieu_ung_re_chuot', label: 'Độ mờ Logo khi rê chuột (0 đến 1)', cssVar: '--aq-logo-hover-opacity', kind: 'number', defaultValue: '1' },
  { key: 'card_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền thẻ nghiệp vụ khi rê chuột', cssVar: '--aq-card-hover-bg', kind: 'color', defaultValue: 'rgba(254, 242, 242, 0.5)' },
  { key: 'card_hover_border', section: 'hieu_ung_re_chuot', label: 'Viền thẻ nghiệp vụ khi rê chuột', cssVar: '--aq-card-hover-border', kind: 'color', defaultValue: '#fca5a5' },
  { key: 'card_hover_shadow', section: 'hieu_ung_re_chuot', label: 'Bóng đổ thẻ khi rê chuột', cssVar: '--aq-card-hover-shadow', kind: 'shadow', defaultValue: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)' },
  { key: 'card_hover_lift', section: 'hieu_ung_re_chuot', label: 'Độ nổi thẻ khi rê chuột (vd: 0px hoặc -2px)', cssVar: '--aq-card-hover-lift', kind: 'length', defaultValue: '0px' },
  { key: 'row_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền dòng bảng dữ liệu khi rê chuột', cssVar: '--aq-row-hover-bg', kind: 'color', defaultValue: '#f9fafb' },
  { key: 'option_hover_bg', section: 'hieu_ung_re_chuot', label: 'Nền đáp án câu hỏi / nút xám khi rê chuột', cssVar: '--aq-option-hover-bg', kind: 'color', defaultValue: '#f3f4f6' },

  // Banner Hero
  { key: 'hero_start', section: 'banner_hero', label: 'Màu bắt đầu (bên trái)', cssVar: '--aq-hero-start', kind: 'color', defaultValue: '#8b0000' },
  { key: 'hero_mid', section: 'banner_hero', label: 'Màu giữa banner', cssVar: '--aq-hero-mid', kind: 'color', defaultValue: '#b22222' },
  { key: 'hero_end', section: 'banner_hero', label: 'Màu kết thúc (bên phải)', cssVar: '--aq-hero-end', kind: 'color', defaultValue: '#ffffff' },
  { key: 'hero_text', section: 'banner_hero', label: 'Màu chữ tiêu đề banner', cssVar: '--aq-hero-text', kind: 'color', defaultValue: '#ffffff' },
  { key: 'hero_subtitle', section: 'banner_hero', label: 'Màu chữ phụ banner', cssVar: '--aq-hero-subtitle', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'hero_wave_1', section: 'banner_hero', label: 'Sóng đồ họa lớp 1', cssVar: '--aq-hero-wave-1', kind: 'color', defaultValue: '#ffffff' },
  { key: 'hero_wave_2', section: 'banner_hero', label: 'Sóng đồ họa lớp 2', cssVar: '--aq-hero-wave-2', kind: 'color', defaultValue: '#fecaca' },
  { key: 'hero_wave_3', section: 'banner_hero', label: 'Sóng đồ họa lớp 3', cssVar: '--aq-hero-wave-3', kind: 'color', defaultValue: '#dc2626' },
  { key: 'hero_border', section: 'banner_hero', label: 'Viền khung banner', cssVar: '--aq-hero-border', kind: 'color', defaultValue: '#fee2e2' },
  { key: 'hero_stats_bg', section: 'banner_hero', label: 'Nền các thẻ thống kê (nghiệp vụ, câu hỏi) trên banner', cssVar: '--aq-hero-stats-bg', kind: 'color', defaultValue: 'rgba(255, 255, 255, 0.15)', groups: ['bg'] },
  { key: 'hero_stats_text', section: 'banner_hero', label: 'Màu chữ thống kê (nghiệp vụ, câu hỏi) trên banner', cssVar: '--aq-hero-stats-text', kind: 'color', defaultValue: '#ffffff', groups: ['text'] },
  { key: 'hero_stats_border', section: 'banner_hero', label: 'Viền các thẻ thống kê trên banner', cssVar: '--aq-hero-stats-border', kind: 'color', defaultValue: 'rgba(255, 255, 255, 0.25)', groups: ['border'] },

  // Khung Thi thử trên Trang chủ
  { key: 'mock_from', section: 'khung_thi_thu', label: 'Nền chuyển sắc bắt đầu', cssVar: '--aq-mock-from', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'mock_to', section: 'khung_thi_thu', label: 'Nền chuyển sắc kết thúc', cssVar: '--aq-mock-to', kind: 'color', defaultValue: '#ecfdf5' },
  { key: 'mock_border', section: 'khung_thi_thu', label: 'Viền khung Thi thử', cssVar: '--aq-mock-border', kind: 'color', defaultValue: '#fecaca' },
  { key: 'mock_badge_bg', section: 'khung_thi_thu', label: 'Nền nhãn THI THỬ', cssVar: '--aq-mock-badge-bg', kind: 'color', defaultValue: '#b22222' },
  { key: 'mock_badge_text', section: 'khung_thi_thu', label: 'Chữ nhãn THI THỬ', cssVar: '--aq-mock-badge-text', kind: 'color', defaultValue: '#ffffff' },

  // Thẻ môn nghiệp vụ & nhãn góc số câu hỏi
  { key: 'subject_card_bg', section: 'the_nghiep_vu', label: 'Nền thẻ môn nghiệp vụ', cssVar: '--aq-subject-card-bg', kind: 'color', defaultValue: '#ffffff' },
  { key: 'subject_card_border', section: 'the_nghiep_vu', label: 'Viền thẻ môn nghiệp vụ', cssVar: '--aq-subject-card-border', kind: 'color', defaultValue: '#fee2e2' },
  { key: 'subject_badge_bg', section: 'the_nghiep_vu', label: 'Nền nhãn đợt ôn trên thẻ', cssVar: '--aq-subject-badge-bg', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'subject_badge_text', section: 'the_nghiep_vu', label: 'Màu chữ nhãn đợt ôn trên thẻ', cssVar: '--aq-subject-badge-text', kind: 'color', defaultValue: '#b22222' },
  { key: 'subject_badge_border', section: 'the_nghiep_vu', label: 'Viền nhãn đợt ôn trên thẻ', cssVar: '--aq-subject-badge-border', kind: 'color', defaultValue: '#fecaca' },
  { key: 'subject_title_color', section: 'the_nghiep_vu', label: 'Màu tiêu đề môn nghiệp vụ', cssVar: '--aq-subject-title', kind: 'color', defaultValue: '#111827' },
  { key: 'subject_title_hover_color', section: 'the_nghiep_vu', label: 'Màu tiêu đề môn khi rê chuột', cssVar: '--aq-subject-title-hover', kind: 'color', defaultValue: '#b22222' },
  { key: 'subject_ribbon_bg', section: 'the_nghiep_vu', label: 'Nền nhãn góc số câu hỏi', cssVar: '--aq-subject-ribbon-bg', kind: 'color', defaultValue: '#b22222' },
  { key: 'subject_ribbon_hover_bg', section: 'the_nghiep_vu', label: 'Nền nhãn góc số câu hỏi khi rê chuột', cssVar: '--aq-subject-ribbon-hover-bg', kind: 'color', defaultValue: '#991b1b' },
  { key: 'subject_ribbon_text', section: 'the_nghiep_vu', label: 'Màu chữ nhãn góc số câu hỏi', cssVar: '--aq-subject-ribbon-text', kind: 'color', defaultValue: '#ffffff' },
  { key: 'subject_ribbon_radius', section: 'the_nghiep_vu', label: 'Bo góc trên bên trái nhãn số câu hỏi', cssVar: '--aq-subject-ribbon-radius', kind: 'length', defaultValue: '16px' },

  // Hộp thoại vào ôn tập & thi thử
  { key: 'modal_header_start', section: 'hop_thoai', label: 'Màu bắt đầu nền tiêu đề hộp thoại', cssVar: '--aq-modal-header-start', kind: 'color', defaultValue: '#8b0000' },
  { key: 'modal_header_mid', section: 'hop_thoai', label: 'Màu giữa nền tiêu đề hộp thoại', cssVar: '--aq-modal-header-mid', kind: 'color', defaultValue: '#b22222' },
  { key: 'modal_header_end', section: 'hop_thoai', label: 'Màu kết thúc nền tiêu đề hộp thoại', cssVar: '--aq-modal-header-end', kind: 'color', defaultValue: '#991b1b' },
  { key: 'modal_header_text', section: 'hop_thoai', label: 'Màu chữ tiêu đề hộp thoại', cssVar: '--aq-modal-header-text', kind: 'color', defaultValue: '#ffffff' },
  { key: 'modal_header_badge_bg', section: 'hop_thoai', label: 'Nền nhãn kỳ thi trong đầu hộp thoại', cssVar: '--aq-modal-header-badge-bg', kind: 'color', defaultValue: 'rgba(255, 255, 255, 0.2)' },
  { key: 'modal_header_badge_text', section: 'hop_thoai', label: 'Màu chữ nhãn kỳ thi trong đầu hộp thoại', cssVar: '--aq-modal-header-badge-text', kind: 'color', defaultValue: '#ffffff' },
  { key: 'modal_close_bg', section: 'hop_thoai', label: 'Nền nút đóng (X) hộp thoại', cssVar: '--aq-modal-close-bg', kind: 'color', defaultValue: 'rgba(0, 0, 0, 0.1)' },
  { key: 'modal_close_hover_bg', section: 'hop_thoai', label: 'Nền nút đóng (X) khi rê chuột', cssVar: '--aq-modal-close-hover-bg', kind: 'color', defaultValue: 'rgba(0, 0, 0, 0.2)' },
  { key: 'modal_close_color', section: 'hop_thoai', label: 'Màu biểu tượng đóng (X)', cssVar: '--aq-modal-close-color', kind: 'color', defaultValue: '#ffffff' },

  // Nút bấm & màu nút bấm
  { key: 'btn_primary_text', section: 'nut_bam', label: 'Màu chữ nút bấm chính (Vào thi, Lưu, Tạo mới)', cssVar: '--aq-btn-primary-text', kind: 'color', defaultValue: '#ffffff', groups: ['button', 'text'] },
  { key: 'btn_secondary_text', section: 'nut_bam', label: 'Màu chữ nút bấm phụ (Nộp bài, Hoàn thành)', cssVar: '--aq-btn-secondary-text', kind: 'color', defaultValue: '#ffffff', groups: ['button', 'text'] },
  { key: 'btn_outline_bg', section: 'nut_bam', label: 'Màu nền nút bấm viền phụ (Cơ cấu, Hủy, Đóng)', cssVar: '--aq-btn-outline-bg', kind: 'color', defaultValue: '#ffffff', groups: ['button', 'bg'] },
  { key: 'btn_outline_text', section: 'nut_bam', label: 'Màu chữ nút bấm viền phụ', cssVar: '--aq-btn-outline-text', kind: 'color', defaultValue: '#374151', groups: ['button', 'text'] },
  { key: 'btn_outline_border', section: 'nut_bam', label: 'Màu khung viền nút bấm phụ', cssVar: '--aq-btn-outline-border', kind: 'color', defaultValue: '#d1d5db', groups: ['button', 'border'] },

  // Màu sắc từng dòng & bảng dữ liệu
  { key: 'row_bg', section: 'mau_tung_dong', label: 'Màu nền dòng dữ liệu (dòng lẻ / mặc định)', cssVar: '--aq-row-bg', kind: 'color', defaultValue: '#ffffff', groups: ['row', 'bg'] },
  { key: 'row_alt_bg', section: 'mau_tung_dong', label: 'Màu nền dòng dữ liệu xen kẽ (dòng chẵn)', cssVar: '--aq-row-alt-bg', kind: 'color', defaultValue: '#ffffff', groups: ['row', 'bg'] },
  { key: 'row_text_color', section: 'mau_tung_dong', label: 'Màu chữ trong từng dòng bảng', cssVar: '--aq-row-text', kind: 'color', defaultValue: '#374151', groups: ['row', 'text'] },
  { key: 'row_border_color', section: 'mau_tung_dong', label: 'Màu đường kẻ ngăn cách từng dòng', cssVar: '--aq-row-border', kind: 'color', defaultValue: '#f3f4f6', groups: ['row', 'border'] },
  { key: 'table_header_bg', section: 'mau_tung_dong', label: 'Màu nền dòng tiêu đề bảng', cssVar: '--aq-table-header-bg', kind: 'color', defaultValue: '#f3f4f6', groups: ['row', 'bg'] },
  { key: 'table_header_text', section: 'mau_tung_dong', label: 'Màu chữ dòng tiêu đề bảng', cssVar: '--aq-table-header-text', kind: 'color', defaultValue: '#374151', groups: ['row', 'text'] },

  // Thanh cuộn trang (Scrollbar)
  { key: 'scrollbar_width', section: 'thanh_cuon', label: 'Độ dày thanh cuộn', cssVar: '--aq-scrollbar-width', kind: 'length', defaultValue: '8px' },
  { key: 'scrollbar_radius', section: 'thanh_cuon', label: 'Độ bo tròn thanh cuộn', cssVar: '--aq-scrollbar-radius', kind: 'length', defaultValue: '9999px' },
  { key: 'scrollbar_track_bg', section: 'thanh_cuon', label: 'Màu nền rãnh cuộn', cssVar: '--aq-scrollbar-track-bg', kind: 'color', defaultValue: '#f3f4f6' },
  { key: 'scrollbar_thumb_bg', section: 'thanh_cuon', label: 'Màu thanh kéo cuộn', cssVar: '--aq-scrollbar-thumb-bg', kind: 'color', defaultValue: '#c79ca0' },
  { key: 'scrollbar_thumb_hover_bg', section: 'thanh_cuon', label: 'Màu thanh kéo khi rê chuột', cssVar: '--aq-scrollbar-thumb-hover-bg', kind: 'color', defaultValue: '#b22222' },
  { key: 'scrollbar_thumb_active_bg', section: 'thanh_cuon', label: 'Màu thanh kéo khi nhấn giữ', cssVar: '--aq-scrollbar-thumb-active-bg', kind: 'color', defaultValue: '#991b1b' },

  // Trạng thái cảnh báo
  { key: 'warning_bg', section: 'trang_thai', label: 'Nền cảnh báo / đánh dấu', cssVar: '--aq-warning-bg', kind: 'color', defaultValue: '#fef3c7' },
  { key: 'warning_text', section: 'trang_thai', label: 'Chữ cảnh báo / biểu tượng', cssVar: '--aq-warning-text', kind: 'color', defaultValue: '#d97706' },
  { key: 'warning_border', section: 'trang_thai', label: 'Viền cảnh báo', cssVar: '--aq-warning-border', kind: 'color', defaultValue: '#fcd34d' },

  // Logo & bôi đen
  { key: 'logo_text_color', section: 'logo_va_tieu_de', label: 'Màu chữ Quiz ở Logo', cssVar: '--aq-logo-color', kind: 'color', defaultValue: '#b22222' },
  { key: 'selection_bg', section: 'logo_va_tieu_de', label: 'Màu nền khi bôi đen chữ', cssVar: '--aq-selection-bg', kind: 'color', defaultValue: '#b22222' },
  { key: 'selection_text', section: 'logo_va_tieu_de', label: 'Màu chữ khi bôi đen', cssVar: '--aq-selection-text', kind: 'color', defaultValue: '#ffffff' },

  // Đáp án đúng trong phần ôn tập
  { key: 'correct_option_bg', section: 'dap_an_dung', label: 'Màu nền câu trả lời đúng', cssVar: '--aq-correct-option-bg', kind: 'color', defaultValue: '#ecfdf5', groups: ['bg'] },
  { key: 'correct_option_border', section: 'dap_an_dung', label: 'Màu viền câu trả lời đúng', cssVar: '--aq-correct-option-border', kind: 'color', defaultValue: '#10b981', groups: ['border'] },
  { key: 'correct_option_text', section: 'dap_an_dung', label: 'Màu chữ câu trả lời đúng', cssVar: '--aq-correct-option-text', kind: 'color', defaultValue: '#006837', groups: ['text'] },
  { key: 'correct_option_badge_bg', section: 'dap_an_dung', label: 'Màu nền nhãn chữ cái (A, B, C, D) câu trả lời đúng', cssVar: '--aq-correct-option-badge-bg', kind: 'color', defaultValue: '#006837', groups: ['button', 'bg'] },
  { key: 'correct_option_badge_text', section: 'dap_an_dung', label: 'Màu chữ nhãn chữ cái (A, B, C, D) câu trả lời đúng', cssVar: '--aq-correct-option-badge-text', kind: 'color', defaultValue: '#ffffff', groups: ['button', 'text'] },

  // Font & bo góc
  { key: 'font_family', section: 'font_va_bo_goc', label: 'Tên font chữ chính', cssVar: '--aq-font-family', kind: 'font', defaultValue: 'Be Vietnam Pro' },
  { key: 'radius_card', section: 'font_va_bo_goc', label: 'Bo góc thẻ lớn (rounded-2xl)', cssVar: '--aq-radius-card', kind: 'length', defaultValue: '16px' },
  { key: 'radius_button', section: 'font_va_bo_goc', label: 'Bo góc nút bấm / ô nhỏ (rounded-xl)', cssVar: '--aq-radius-button', kind: 'length', defaultValue: '12px' },
  { key: 'radius_input', section: 'font_va_bo_goc', label: 'Bo góc hộp thoại nhỏ (rounded-lg)', cssVar: '--aq-radius-input', kind: 'length', defaultValue: '8px' },
];

export const DEFAULT_SKIN_TOKENS: Record<string, string> = SKIN_FIELDS.reduce<Record<string, string>>(
  (acc, field) => {
    acc[field.key] = field.defaultValue;
    return acc;
  },
  {}
);

export const DEFAULT_SKIN: AqSkin = {
  id: DEFAULT_SKIN_ID,
  name: 'Mặc định',
  author: 'AQuiz',
  version: '1.2.0',
  description:
    'Giao diện mặc định hiện tại của hệ thống AQuiz bao gồm đầy đủ màu sắc, topmenu, icon, hiệu ứng rê chuột, thẻ nghiệp vụ có nhãn góc số câu hỏi, đầu hộp thoại và thanh cuộn trang.',
  isBuiltIn: true,
  tokens: { ...DEFAULT_SKIN_TOKENS },
  customCss: '',
};

/**
 * Derive sensible fallback values for newer/optional sections when a custom
 * .aq file only defines base colors (e.g., primary/secondary/surface).
 */
const DERIVED_FALLBACK_MAP: Record<string, string> = {
  subject_card_bg: 'surface_bg',
  subject_card_border: 'primary_100',
  subject_badge_bg: 'primary_50',
  subject_badge_text: 'primary',
  subject_badge_border: 'primary_200',
  subject_title_color: 'text_primary',
  subject_title_hover_color: 'primary',
  subject_ribbon_bg: 'primary',
  subject_ribbon_hover_bg: 'primary_hover',
  modal_header_start: 'primary_dark',
  modal_header_mid: 'primary',
  modal_header_end: 'primary_hover',
  scrollbar_track_bg: 'subtle_bg',
  scrollbar_thumb_hover_bg: 'primary',
  scrollbar_thumb_active_bg: 'primary_hover',
  mock_badge_bg: 'primary',
  logo_text_color: 'primary',
  selection_bg: 'primary',
  nav_link_active_bg: 'primary_50',
  nav_link_active_text: 'primary',
  nav_auth_btn_bg: 'primary',
  nav_auth_btn_hover_bg: 'primary_hover',
  nav_menu_icon_hover_bg: 'primary_50',
  nav_menu_icon_hover_color: 'primary',
  nav_feedback_hover_bg: 'secondary_50',
  nav_feedback_hover_color: 'secondary',
  nav_logout_hover_bg: 'primary_50',
  nav_logout_hover_color: 'primary_600',
  header_border: 'primary_100',
  header_bg: 'surface_bg',
  footer_bg: 'surface_bg',
  row_bg: 'surface_bg',
  row_alt_bg: 'surface_bg',
  row_hover_bg: 'page_bg',
  row_text_color: 'text_secondary',
  row_border_color: 'border_light',
  table_header_bg: 'subtle_bg',
  table_header_text: 'text_secondary',
  btn_outline_bg: 'surface_bg',
  btn_outline_text: 'text_secondary',
  btn_outline_border: 'border_strong',
  option_hover_bg: 'subtle_bg',
  hero_stats_bg: 'subtle_bg',
  hero_stats_text: 'text_primary',
  hero_stats_border: 'border_strong',
  correct_option_bg: 'secondary_50',
  correct_option_border: 'secondary_500',
  correct_option_text: 'secondary',
  correct_option_badge_bg: 'secondary',
  correct_option_badge_text: 'btn_secondary_text',
};

const mergeTokensWithDerivedFallbacks = (rawTokens?: Record<string, string>): Record<string, string> => {
  const input = rawTokens || {};
  const result: Record<string, string> = {};
  for (const f of SKIN_FIELDS) {
    const explicit = input[f.key];
    if (explicit && typeof explicit === 'string' && explicit.trim()) {
      result[f.key] = explicit.trim();
      continue;
    }
    const fallbackKey = DERIVED_FALLBACK_MAP[f.key];
    const fallbackVal = fallbackKey ? input[fallbackKey] : undefined;
    if (fallbackVal && typeof fallbackVal === 'string' && fallbackVal.trim()) {
      result[f.key] = fallbackVal.trim();
    } else {
      result[f.key] = f.defaultValue;
    }
  }
  return result;
};

const COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)|transparent)$/;
const LENGTH_RE = /^(0|-?\d+(\.\d+)?(px|rem|em|%))$/;
const FONT_RE = /^[a-zA-Z0-9\s,'"_.-]{1,120}$/;
const SHADOW_RE = /^(none|[\d\s.,pxrem()rgba#-]{1,200})$/i;
const FILTER_RE = /^(none|([a-z-]+\([0-9.%deg\s-]+\)\s*)+)$/i;
const TIME_RE = /^\d+(\.\d+)?(ms|s)$/;
const NUMBER_RE = /^(0|1|0?\.\d+)$/;

const DANGEROUS_CSS_RE = /(@import|javascript\s*:|expression\s*\(|behavior\s*:|-moz-binding|<\/style)/i;

const isValidFieldValue = (kind: SkinFieldMeta['kind'], val: string): boolean => {
  switch (kind) {
    case 'color':
      return COLOR_RE.test(val);
    case 'length':
      return LENGTH_RE.test(val);
    case 'font':
      return FONT_RE.test(val);
    case 'shadow':
      return SHADOW_RE.test(val) && !DANGEROUS_CSS_RE.test(val);
    case 'filter':
      return FILTER_RE.test(val) && !DANGEROUS_CSS_RE.test(val);
    case 'time':
      return TIME_RE.test(val);
    case 'number':
      return NUMBER_RE.test(val);
    default:
      return false;
  }
};

const sanitizeId = (raw: string): string => {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || `skin_${Date.now()}`;
};

export const sanitizeCustomCss = (css: string): { safeCss: string; stripped: boolean } => {
  if (!css || !css.trim()) return { safeCss: '', stripped: false };
  const lines = css.split(/\r?\n/);
  let stripped = false;
  const kept = lines.filter((line) => {
    if (DANGEROUS_CSS_RE.test(line)) {
      stripped = true;
      return false;
    }
    return true;
  });
  return { safeCss: kept.join('\n').trim(), stripped };
};

export const serializeSkinToAq = (skin: AqSkin): string => {
  const lines: string[] = [
    '# ============================================================',
    '# FILE GIAO DIEN AQUIZ (.aq) - MO & CHINH SUA BANG NOTEPAD',
    '# ============================================================',
    '# Bao gom day du: bang mau, topmenu, icon topmenu, hieu ung',
    '# re chuot (hover), banner, khung thi thu, the nghiep vu &',
    '# nhan goc so cau hoi, hop thoai, thanh cuon, logo, font, bo goc.',
    '# Luu file voi ma hoa UTF-8 khi chinh sua bang Notepad.',
    '# Meo: Xoa hoac them dau # truoc mot dong tuy chon neu muon',
    '# he thong tu dong dong bo mau theo mau chinh (primary).',
    '# ============================================================',
    '',
    '[thong_tin]',
    `id = ${skin.id || 'custom_skin'}`,
    `name = ${skin.name || 'Giao diện tùy chỉnh'}`,
    `author = ${skin.author || 'AQuiz'}`,
    `version = ${skin.version || '1.2.0'}`,
    `description = ${skin.description || ''}`,
    '',
  ];

  for (const section of SKIN_SECTIONS) {
    lines.push(`[${section.id}]`);
    lines.push(`# ${section.title}`);
    lines.push(`# ${section.description}`);
    const fields = SKIN_FIELDS.filter((f) => f.section === section.id);
    for (const f of fields) {
      const value = skin.tokens?.[f.key] ?? f.defaultValue;
      lines.push(`# ${f.label}`);
      lines.push(`${f.key} = ${value}`);
    }
    lines.push('');
  }

  lines.push('[css_tuy_chinh]');
  lines.push('# (Tuy chon) Viet them CSS nang cao o ben duoi.');
  lines.push('# Luu y: Khong su dung @import hoac javascript:.');
  if (skin.customCss && skin.customCss.trim()) {
    lines.push(skin.customCss.trim());
  } else {
    lines.push('# Vi du:');
    lines.push('# header { box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08); }');
  }
  lines.push('');

  return lines.join('\r\n');
};

export const parseAqToSkin = (
  rawContent: string
): { skin?: AqSkin; errors: string[]; warnings: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rawContent || !rawContent.trim()) {
    return { errors: ['File giao diện trống.'], warnings };
  }

  const cleaned = rawContent.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/);

  let currentSection = '';
  const meta: Record<string, string> = {};
  const explicitTokens: Record<string, string> = {};
  const customCssLines: string[] = [];
  let matchedAnyKey = false;

  const fieldMap = new Map(SKIN_FIELDS.map((f) => [f.key.toLowerCase(), f]));

  lines.forEach((rawLine, idx) => {
    const lineNum = idx + 1;
    const trimmed = rawLine.trim();

    if (!trimmed) return;

    const secMatch = trimmed.match(/^\[([a-zA-Z0-9_-]+)\]$/);
    if (secMatch) {
      currentSection = secMatch[1].toLowerCase();
      return;
    }

    if (trimmed.startsWith('#') || trimmed.startsWith(';')) {
      return;
    }

    if (currentSection === 'css_tuy_chinh') {
      customCssLines.push(rawLine);
      return;
    }

    const eqIdx = rawLine.indexOf('=');
    if (eqIdx === -1) {
      warnings.push(`Dòng ${lineNum}: bỏ qua vì thiếu dấu "=" (${trimmed.slice(0, 40)}).`);
      return;
    }

    const rawKey = rawLine.slice(0, eqIdx).trim().toLowerCase();
    let rawVal = rawLine.slice(eqIdx + 1).trim();

    if (
      (rawVal.startsWith('"') && rawVal.endsWith('"') && rawVal.length >= 2) ||
      (rawVal.startsWith("'") && rawVal.endsWith("'") && rawVal.length >= 2)
    ) {
      rawVal = rawVal.slice(1, -1).trim();
    }

    if (currentSection === 'thong_tin' || ['id', 'name', 'author', 'version', 'description'].includes(rawKey)) {
      meta[rawKey] = rawVal;
      matchedAnyKey = true;
      return;
    }

    const field = fieldMap.get(rawKey);
    if (!field) {
      warnings.push(`Dòng ${lineNum}: không nhận ra thuộc tính "${rawKey}".`);
      return;
    }

    matchedAnyKey = true;

    if (!rawVal) {
      return;
    }

    if (isValidFieldValue(field.kind, rawVal)) {
      explicitTokens[field.key] = rawVal;
    } else {
      warnings.push(`Dòng ${lineNum}: giá trị không hợp lệ cho "${rawKey}" (${rawVal}), giữ mặc định.`);
    }
  });

  if (!matchedAnyKey) {
    errors.push('Không tìm thấy cấu hình hợp lệ trong file .aq. Hãy dựa trên file mẫu skin.aq.');
    return { errors, warnings };
  }

  const rawCss = customCssLines.join('\n').trim();
  const { safeCss, stripped } = sanitizeCustomCss(rawCss);
  if (stripped) {
    warnings.push('Một số dòng CSS không an toàn (@import/javascript) đã bị loại bỏ tự động.');
  }

  const id = sanitizeId(meta.id || meta.name || `custom_${Date.now()}`);
  const finalId = id === DEFAULT_SKIN_ID ? `${id}_custom_${Date.now().toString(36)}` : id;
  const tokens = mergeTokensWithDerivedFallbacks(explicitTokens);

  const skin: AqSkin = {
    id: finalId,
    name: (meta.name || id).trim().slice(0, 120),
    author: (meta.author || 'Tùy chỉnh').trim().slice(0, 80),
    version: (meta.version || '1.2.0').trim().slice(0, 30),
    description: (meta.description || '').trim().slice(0, 500),
    isBuiltIn: false,
    tokens,
    customCss: safeCss,
    updatedAt: new Date().toISOString(),
  };

  return { skin, errors, warnings };
};

const CUSTOM_STYLE_ELEMENT_ID = 'aq-custom-skin-css';

export const hasCustomSkinOverrides = (skin: AqSkin | null | undefined): boolean => {
  if (!skin) return false;
  if (skin.customCss && skin.customCss.trim()) return true;
  const tokens = skin.tokens || {};
  return SKIN_FIELDS.some((f) => {
    const val = tokens[f.key];
    return typeof val === 'string' && val.trim() !== '' && val.trim() !== f.defaultValue;
  });
};

export const toHexColorInput = (raw: string, fallback = '#000000'): string => {
  const v = (raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9a-fA-F]{8}$/.test(v)) return v.slice(0, 7).toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    const r = v[1];
    const g = v[2];
    const b = v[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  const rgbaMatch = v.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
  if (rgbaMatch) {
    const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(Number(rgbaMatch[1]))}${toHex(Number(rgbaMatch[2]))}${toHex(Number(rgbaMatch[3]))}`;
  }
  return fallback;
};

export const applyPickerColorPreservingAlpha = (newHex: string, previousValue: string): string => {
  const prev = (previousValue || '').trim();
  const alphaMatch = prev.match(/^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|1|0?\.\d+)\s*\)$/i);
  if (alphaMatch && Number(alphaMatch[1]) < 1 && /^#[0-9a-fA-F]{6}$/.test(newHex)) {
    const r = parseInt(newHex.slice(1, 3), 16);
    const g = parseInt(newHex.slice(3, 5), 16);
    const b = parseInt(newHex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alphaMatch[1]})`;
  }
  return newHex;
};

export const applySkinToDocument = (
  skin: AqSkin | null,
  options?: { forceApply?: boolean }
): void => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const existingStyle = document.getElementById(CUSTOM_STYLE_ELEMENT_ID);

  const shouldUseDefaultRaw =
    !skin || (skin.id === DEFAULT_SKIN_ID && !options?.forceApply && !hasCustomSkinOverrides(skin));

  if (shouldUseDefaultRaw) {
    delete root.dataset.aqSkinActive;
    for (const f of SKIN_FIELDS) {
      root.style.removeProperty(f.cssVar);
    }
    root.style.removeProperty('--aq-font-stack');
    if (existingStyle) existingStyle.remove();
    return;
  }

  root.dataset.aqSkinActive = '1';
  const merged = mergeTokensWithDerivedFallbacks(skin.tokens);

  for (const f of SKIN_FIELDS) {
    const val = merged[f.key] ?? f.defaultValue;
    root.style.setProperty(f.cssVar, val);
  }

  const fontName = (merged.font_family || 'Be Vietnam Pro').replace(/['"]/g, '').trim();
  root.style.setProperty(
    '--aq-font-stack',
    `'${fontName}', 'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`
  );

  const { safeCss } = sanitizeCustomCss(skin.customCss || '');
  if (safeCss) {
    const styleEl = existingStyle || document.createElement('style');
    styleEl.id = CUSTOM_STYLE_ELEMENT_ID;
    styleEl.textContent = safeCss;
    if (!existingStyle) {
      document.head.appendChild(styleEl);
    }
  } else if (existingStyle) {
    existingStyle.remove();
  }
};

export const downloadAqFile = (filename: string, content: string): void => {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.aq') ? filename : `${filename}.aq`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const normalizeSkin = (raw: unknown): AqSkin | null => {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' && r.id.trim() ? r.id.trim() : '';
  const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim() : '';
  if (!id || !name || id === DEFAULT_SKIN_ID) return null;

  const rawTokens = r.tokens && typeof r.tokens === 'object' ? (r.tokens as Record<string, unknown>) : {};
  const explicitTokens: Record<string, string> = {};
  for (const f of SKIN_FIELDS) {
    const v = rawTokens[f.key];
    if (typeof v === 'string' && v.trim() && isValidFieldValue(f.kind, v.trim())) {
      explicitTokens[f.key] = v.trim();
    }
  }
  const tokens = mergeTokensWithDerivedFallbacks(explicitTokens);

  const { safeCss } = sanitizeCustomCss(typeof r.customCss === 'string' ? r.customCss : '');

  return {
    id,
    name: name.slice(0, 120),
    author: typeof r.author === 'string' ? r.author.slice(0, 80) : 'Tùy chỉnh',
    version: typeof r.version === 'string' ? r.version.slice(0, 30) : '1.2.0',
    description: typeof r.description === 'string' ? r.description.slice(0, 500) : '',
    isBuiltIn: false,
    tokens,
    customCss: safeCss,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
  };
};

export const getOrderedSkins = (skins: AqSkin[]): AqSkin[] => {
  const seen = new Set<string>();
  const result: AqSkin[] = [];
  let hasDefault = false;

  for (const s of skins) {
    if (!s || !s.id || seen.has(s.id)) continue;
    seen.add(s.id);
    if (s.id === DEFAULT_SKIN_ID) {
      hasDefault = true;
      const customName =
        typeof s.name === 'string' && s.name.trim()
          ? s.name.trim().slice(0, 120)
          : DEFAULT_SKIN.name;
      const tokens =
        s.tokens && typeof s.tokens === 'object' && Object.keys(s.tokens).length > 0
          ? mergeTokensWithDerivedFallbacks(s.tokens)
          : { ...DEFAULT_SKIN_TOKENS };
      result.push({
        ...DEFAULT_SKIN,
        name: customName,
        tokens,
        customCss: typeof s.customCss === 'string' ? s.customCss : '',
        updatedAt: s.updatedAt,
      });
    } else {
      result.push(s);
    }
  }

  if (!hasDefault) {
    result.unshift(DEFAULT_SKIN);
  }
  return result;
};

export const normalizeSkinsList = (rawItems: unknown): AqSkin[] => {
  if (!Array.isArray(rawItems)) return [];
  const seen = new Set<string>();
  const result: AqSkin[] = [];

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === 'string' ? r.id.trim() : '';
    if (!id || seen.has(id)) continue;
    if (id === DEFAULT_SKIN_ID) {
      seen.add(id);
      const customName =
        typeof r.name === 'string' && r.name.trim()
          ? r.name.trim().slice(0, 120)
          : DEFAULT_SKIN.name;
      const rawTokens =
        r.tokens && typeof r.tokens === 'object' ? (r.tokens as Record<string, unknown>) : {};
      const explicitTokens: Record<string, string> = {};
      for (const f of SKIN_FIELDS) {
        const v = rawTokens[f.key];
        if (typeof v === 'string' && v.trim() && isValidFieldValue(f.kind, v.trim())) {
          explicitTokens[f.key] = v.trim();
        }
      }
      const tokens =
        Object.keys(explicitTokens).length > 0
          ? mergeTokensWithDerivedFallbacks(explicitTokens)
          : { ...DEFAULT_SKIN_TOKENS };
      const { safeCss } = sanitizeCustomCss(typeof r.customCss === 'string' ? r.customCss : '');
      result.push({
        ...DEFAULT_SKIN,
        name: customName,
        tokens,
        customCss: safeCss,
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : undefined,
      });
    } else {
      const normalized = normalizeSkin(raw);
      if (normalized) {
        seen.add(normalized.id);
        result.push(normalized);
      }
    }
  }

  return result;
};

const FIELD_GROUP_BY_KEY: Record<string, SkinFilterGroup[]> = {
  // Buttons & Button colors
  primary: ['button', 'bg'],
  primary_hover: ['button', 'bg'],
  primary_dark: ['button', 'bg'],
  secondary: ['button', 'bg'],
  secondary_hover: ['button', 'bg'],
  nav_auth_btn_bg: ['button', 'bg'],
  nav_auth_btn_text: ['button', 'text'],
  nav_auth_btn_hover_bg: ['button', 'bg'],
  modal_close_bg: ['button', 'bg'],
  modal_close_hover_bg: ['button', 'bg'],
  modal_close_color: ['button', 'text'],
  radius_button: ['button'],

  // Rows & Dividers
  row_hover_bg: ['row', 'bg'],
  option_hover_bg: ['row', 'bg'],
  border_light: ['row', 'border'],
  nav_divider_color: ['row', 'border'],

  // Borders / Frames
  primary_100: ['border', 'bg'],
  primary_200: ['border'],
  primary_300: ['border'],
  secondary_200: ['border'],
  secondary_300: ['border'],
  border_subtle: ['border'],
  border_strong: ['border'],
  header_border: ['border'],
  nav_menu_icon_border: ['border'],
  card_hover_border: ['border'],
  hero_border: ['border'],
  mock_border: ['border'],
  subject_card_border: ['border'],
  subject_badge_border: ['border'],
  warning_border: ['border'],
  radius_card: ['border'],
  radius_input: ['border'],

  // Text colors
  text_primary: ['text'],
  text_secondary: ['text'],
  text_muted: ['text'],
  text_subtle: ['text'],
  nav_link_text: ['text'],
  nav_link_active_text: ['text'],
  nav_link_hover_text: ['text'],
  nav_username_color: ['text'],
  nav_username_hover_color: ['text'],
  nav_menu_icon_color: ['text'],
  nav_menu_icon_hover_color: ['text'],
  nav_feedback_icon_color: ['text'],
  nav_feedback_hover_color: ['text'],
  nav_logout_icon_color: ['text'],
  nav_logout_hover_color: ['text'],
  hero_text: ['text'],
  hero_subtitle: ['text'],
  mock_badge_text: ['text'],
  subject_badge_text: ['text'],
  subject_title_color: ['text'],
  subject_title_hover_color: ['text'],
  subject_ribbon_text: ['text'],
  modal_header_text: ['text'],
  modal_header_badge_text: ['text'],
  warning_text: ['text'],
  logo_text_color: ['text'],
  selection_text: ['text'],

  // Backgrounds
  primary_50: ['bg'],
  secondary_50: ['bg'],
  secondary_100: ['bg'],
  page_bg: ['bg'],
  surface_bg: ['bg'],
  subtle_bg: ['bg'],
  header_bg: ['bg'],
  footer_bg: ['bg'],
  nav_link_active_bg: ['bg'],
  nav_link_hover_bg: ['bg'],
  nav_menu_icon_hover_bg: ['bg'],
  nav_feedback_hover_bg: ['bg'],
  nav_logout_hover_bg: ['bg'],
  card_hover_bg: ['bg'],
  hero_start: ['bg'],
  hero_mid: ['bg'],
  hero_end: ['bg'],
  mock_from: ['bg'],
  mock_to: ['bg'],
  mock_badge_bg: ['bg'],
  subject_card_bg: ['bg'],
  subject_badge_bg: ['bg'],
  subject_ribbon_bg: ['bg'],
  subject_ribbon_hover_bg: ['bg'],
  modal_header_start: ['bg'],
  modal_header_mid: ['bg'],
  modal_header_end: ['bg'],
  modal_header_badge_bg: ['bg'],
  scrollbar_track_bg: ['bg'],
  warning_bg: ['bg'],
  selection_bg: ['bg'],
};

export const fieldMatchesFilterGroup = (
  field: SkinFieldMeta,
  group: 'all' | SkinFilterGroup
): boolean => {
  if (group === 'all') return true;
  if (field.groups && field.groups.includes(group)) return true;
  const mapped = FIELD_GROUP_BY_KEY[field.key];
  return Boolean(mapped && mapped.includes(group));
};
