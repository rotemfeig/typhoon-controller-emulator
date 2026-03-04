export function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[safe-storage] JSON parse failed:', (err as Error).message);
    return fallback;
  }
}

export function safeLocalGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.warn(`[safe-storage] Failed to read "${key}":`, (err as Error).message);
    return null;
  }
}

export function safeLocalSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[safe-storage] Failed to write "${key}":`, (err as Error).message);
  }
}
