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

const DEFAULT_STATIC_HOST_API_URL = 'https://aquizonline.ai.studio';

const resolveApiBaseUrl = (): string => {
  const configured = normalizeBaseUrl(
    import.meta.env.VITE_API_BASE_URL as string | undefined
  );
  if (configured) return configured;

  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host === 'aquiz.online' || host === 'www.aquiz.online') {
      return DEFAULT_STATIC_HOST_API_URL;
    }
  }
  return '';
};

export const apiUrl = (path: string): string => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = resolveApiBaseUrl();
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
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
