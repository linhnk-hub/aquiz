const normalizeBaseUrl = (raw: string | undefined): string => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
};

const API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_BASE_URL as string | undefined
);

export const apiUrl = (path: string): string => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
};

export const getApiErrorMessage = (
  status: number,
  serverError: unknown,
  fallbackMessage: string
): string => {
  if (typeof serverError === 'string' && serverError.trim()) {
    return serverError.trim();
  }
  if (status === 405) {
    return 'Máy chủ hiện tại chỉ phục vụ file tĩnh nên chưa chạy API gửi email (HTTP 405). Vui lòng chạy backend Node.js hoặc cấu hình biến VITE_API_BASE_URL trỏ tới máy chủ API.';
  }
  return `${fallbackMessage} (HTTP ${status}).`;
};
