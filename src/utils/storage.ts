const MAX_STORAGE_VALUE_LENGTH = 1_800_000;

export function safeGetStorageItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetStorageItem(key: string, value: string): void {
  if (value.length > MAX_STORAGE_VALUE_LENGTH) {
    return;
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Safari enforces strict 5MB localStorage limits and throws QuotaExceededError;
    // clear large non-critical cache keys first so session state continues working.
    try {
      window.localStorage.removeItem('aquiz_questions');
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore persistent storage errors (e.g. Private Browsing / restricted webview)
    }
  }
}

export function safeRemoveStorageItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}

export function safeGetStorageJson<T>(key: string, fallback: T): T {
  const raw = safeGetStorageItem(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function safeSetStorageJson(key: string, value: unknown): void {
  try {
    const serialized = JSON.stringify(value);
    safeSetStorageItem(key, serialized);
  } catch {
    // Ignore serialization or quota errors
  }
}
