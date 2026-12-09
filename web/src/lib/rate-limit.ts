interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const globalStore = globalThis as unknown as {
  __loginRateLimit?: Map<string, RateLimitEntry>;
};

const store = globalStore.__loginRateLimit ?? new Map<string, RateLimitEntry>();
globalStore.__loginRateLimit = store;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Rate limit sederhana di memori (5 percobaan per menit per kunci).
 * Cukup untuk demo; gunakan penyimpanan bersama bila aplikasi dijalankan
 * dengan beberapa instance.
 */
export function checkLoginRateLimit(key: string, limit = 5, windowMs = 60_000): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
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

export function resetLoginRateLimit(key: string): void {
  store.delete(key);
}

const publicStore = new Map<string, RateLimitEntry>();

export function checkPublicRateLimit(key: string, limit = 8, windowMs = 60_000): RateLimitResult {
  const now = Date.now();
  const entry = publicStore.get(key);
  if (!entry || entry.resetAt <= now) {
    publicStore.set(key, { count: 1, resetAt: now + windowMs });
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

export function checkRateLimit(key: string, limit = 8, windowMs = 60_000): RateLimitResult {
  return checkPublicRateLimit(key, limit, windowMs);
}

export function resetAllRateLimits(): void {
  publicStore.clear();
  store.clear();
}
