import { AqSkin } from '../types';

export const DEFAULT_SKIN_ID = 'default_aquiz';

export interface SkinFieldMeta {
  key: string;
  section: string;
  label: string;
  cssVar: string;
  kind: 'color' | 'length' | 'font';
  defaultValue: string;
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

  // Khung Thi thử trên Trang chủ
  { key: 'mock_from', section: 'khung_thi_thu', label: 'Nền chuyển sắc bắt đầu', cssVar: '--aq-mock-from', kind: 'color', defaultValue: '#fef2f2' },
  { key: 'mock_to', section: 'khung_thi_thu', label: 'Nền chuyển sắc kết thúc', cssVar: '--aq-mock-to', kind: 'color', defaultValue: '#ecfdf5' },
  { key: 'mock_border', section: 'khung_thi_thu', label: 'Viền khung Thi thử', cssVar: '--aq-mock-border', kind: 'color', defaultValue: '#fecaca' },
  { key: 'mock_badge_bg', section: 'khung_thi_thu', label: 'Nền nhãn THI THỬ', cssVar: '--aq-mock-badge-bg', kind: 'color', defaultValue: '#b22222' },
  { key: 'mock_badge_text', section: 'khung_thi_thu', label: 'Chữ nhãn THI THỬ', cssVar: '--aq-mock-badge-text', kind: 'color', defaultValue: '#ffffff' },

  // Trạng thái cảnh báo
  { key: 'warning_bg', section: 'trang_thai', label: 'Nền cảnh báo / đánh dấu', cssVar: '--aq-warning-bg', kind: 'color', defaultValue: '#fef3c7' },
  { key: 'warning_text', section: 'trang_thai', label: 'Chữ cảnh báo / biểu tượng', cssVar: '--aq-warning-text', kind: 'color', defaultValue: '#d97706' },
  { key: 'warning_border', section: 'trang_thai', label: 'Viền cảnh báo', cssVar: '--aq-warning-border', kind: 'color', defaultValue: '#fcd34d' },

  // Logo & bôi đen
  { key: 'logo_text_color', section: 'logo_va_tieu_de', label: 'Màu chữ Quiz ở Logo', cssVar: '--aq-logo-color', kind: 'color', defaultValue: '#b22222' },
  { key: 'selection_bg', section: 'logo_va_tieu_de', label: 'Màu nền khi bôi đen chữ', cssVar: '--aq-selection-bg', kind: 'color', defaultValue: '#b22222' },
  { key: 'selection_text', section: 'logo_va_tieu_de', label: 'Màu chữ khi bôi đen', cssVar: '--aq-selection-text', kind: 'color', defaultValue: '#ffffff' },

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
  name: 'AQuiz Mặc định (Agribank Đỏ - Xanh)',
  author: 'AQuiz',
  version: '1.0.0',
  description: 'Giao diện mặc định hiện tại của hệ thống AQuiz với tông đỏ đô #b22222 và xanh lá #006837.',
  isBuiltIn: true,
  tokens: { ...DEFAULT_SKIN_TOKENS },
  customCss: '',
};

const COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)|transparent)$/;
const LENGTH_RE = /^(0|\d+(\.\d+)?(px|rem|em|%))$/;
const FONT_RE = /^[a-zA-Z0-9\s,'"_.-]{1,120}$/;

const DANGEROUS_CSS_RE = /(@import|javascript\s*:|expression\s*\(|behavior\s*:|-moz-binding|<\/style)/i;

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
    '# Huong dan:',
    '#   1. Mo file nay bang Notepad (luu lai voi ma hoa UTF-8).',
    '#   2. Chinh sua ma mau (vi du: #b22222) hoac gia tri sau dau "=".',
    '#   3. Doi id va name o muc [thong_tin] de tao giao dien moi.',
    '#   4. Vao He thong -> Giao dien -> Nhap file .aq de ap dung.',
    '#   5. Cac dong bat dau bang dau # hoac ; la chu thich, he thong tu bo qua.',
    '# ============================================================',
    '',
    '[thong_tin]',
    `id = ${skin.id || 'custom_skin'}`,
    `name = ${skin.name || 'Giao diện tùy chỉnh'}`,
    `author = ${skin.author || 'AQuiz'}`,
    `version = ${skin.version || '1.0.0'}`,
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
  const tokens: Record<string, string> = { ...DEFAULT_SKIN_TOKENS };
  const customCssLines: string[] = [];
  let matchedAnyKey = false;

  const fieldMap = new Map(SKIN_FIELDS.map((f) => [f.key.toLowerCase(), f]));

  lines.forEach((rawLine, idx) => {
    const lineNum = idx + 1;
    const trimmed = rawLine.trim();

    if (!trimmed) return;

    // Detect section header like [mau_thuong_hieu]
    const secMatch = trimmed.match(/^\[([a-zA-Z0-9_-]+)\]$/);
    if (secMatch) {
      currentSection = secMatch[1].toLowerCase();
      return;
    }

    // Ignore comment lines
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

    // Remove matching quotes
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
      tokens[field.key] = field.defaultValue;
      return;
    }

    if (field.kind === 'color') {
      if (COLOR_RE.test(rawVal)) {
        tokens[field.key] = rawVal;
      } else {
        warnings.push(`Dòng ${lineNum}: mã màu không hợp lệ cho "${rawKey}" (${rawVal}), giữ mặc định.`);
      }
    } else if (field.kind === 'length') {
      if (LENGTH_RE.test(rawVal)) {
        tokens[field.key] = rawVal;
      } else {
        warnings.push(`Dòng ${lineNum}: kích thước không hợp lệ cho "${rawKey}" (${rawVal}), giữ mặc định.`);
      }
    } else if (field.kind === 'font') {
      if (FONT_RE.test(rawVal)) {
        tokens[field.key] = rawVal;
      } else {
        warnings.push(`Dòng ${lineNum}: tên font không hợp lệ cho "${rawKey}", giữ mặc định.`);
      }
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

  const skin: AqSkin = {
    id: finalId,
    name: (meta.name || id).trim().slice(0, 120),
    author: (meta.author || 'Tùy chỉnh').trim().slice(0, 80),
    version: (meta.version || '1.0.0').trim().slice(0, 30),
    description: (meta.description || '').trim().slice(0, 500),
    isBuiltIn: false,
    tokens,
    customCss: safeCss,
    updatedAt: new Date().toISOString(),
  };

  return { skin, errors, warnings };
};

const CUSTOM_STYLE_ELEMENT_ID = 'aq-custom-skin-css';

export const applySkinToDocument = (skin: AqSkin | null): void => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const existingStyle = document.getElementById(CUSTOM_STYLE_ELEMENT_ID);

  if (!skin || skin.id === DEFAULT_SKIN_ID) {
    delete root.dataset.aqSkinActive;
    for (const f of SKIN_FIELDS) {
      root.style.removeProperty(f.cssVar);
    }
    root.style.removeProperty('--aq-font-stack');
    if (existingStyle) existingStyle.remove();
    return;
  }

  root.dataset.aqSkinActive = '1';
  const merged = { ...DEFAULT_SKIN_TOKENS, ...(skin.tokens || {}) };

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
  const tokens: Record<string, string> = { ...DEFAULT_SKIN_TOKENS };
  for (const f of SKIN_FIELDS) {
    const v = rawTokens[f.key];
    if (typeof v === 'string' && v.trim()) {
      if (f.kind === 'color' && COLOR_RE.test(v.trim())) tokens[f.key] = v.trim();
      else if (f.kind === 'length' && LENGTH_RE.test(v.trim())) tokens[f.key] = v.trim();
      else if (f.kind === 'font' && FONT_RE.test(v.trim())) tokens[f.key] = v.trim();
    }
  }

  const { safeCss } = sanitizeCustomCss(typeof r.customCss === 'string' ? r.customCss : '');

  return {
    id,
    name: name.slice(0, 120),
    author: typeof r.author === 'string' ? r.author.slice(0, 80) : 'Tùy chỉnh',
    version: typeof r.version === 'string' ? r.version.slice(0, 30) : '1.0.0',
    description: typeof r.description === 'string' ? r.description.slice(0, 500) : '',
    isBuiltIn: false,
    tokens,
    customCss: safeCss,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
  };
};
