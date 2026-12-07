interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const globalStore = globalThis as unknown as {
  __rateLimitStore?: Map<string, RateLimitEntry>;
};

const store = globalStore.__rateLimitStore ?? new Map<string, RateLimitEntry>();
globalStore.__rateLimitStore = store;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Rate limit sederhana di memori. Cukup untuk demo satu instance; bila aplikasi
 * dijalankan dengan beberapa instance, gunakan penyimpanan bersama (Redis, dll.).
 */
export function checkRateLimit(
  scope: string,
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const storageKey = `${scope}:${key}`;
  const entry = store.get(storageKey);

  if (!entry || entry.resetAt <= now) {
    store.set(storageKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimit(scope: string, key: string): void {
  store.delete(`${scope}:${key}`);
}

export function resetAllRateLimits(): void {
  store.clear();
}

/** Kompatibilitas dengan endpoint login: 5 percobaan per menit per email+IP. */
export function checkLoginRateLimit(key: string, limit = 5, windowMs = 60_000): RateLimitResult {
  return checkRateLimit("login", key, limit, windowMs);
}

export function resetLoginRateLimit(key: string): void {
  resetRateLimit("login", key);
}
