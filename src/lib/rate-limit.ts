/** Simple in-memory login throttle (per process). Production: Redis/Upstash. */

type Bucket = { fails: number; firstAt: number; blockedUntil?: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 15 * 60 * 1000; // 15 min
const MAX_FAILS = 8;
const BLOCK_MS = 15 * 60 * 1000;

export function checkLoginAllowed(key: string): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b) return { ok: true };
  if (b.blockedUntil && b.blockedUntil > now) {
    return { ok: false, retryAfterSec: Math.ceil((b.blockedUntil - now) / 1000) };
  }
  if (b.blockedUntil && b.blockedUntil <= now) {
    buckets.delete(key);
    return { ok: true };
  }
  if (now - b.firstAt > WINDOW_MS) {
    buckets.delete(key);
    return { ok: true };
  }
  return { ok: true };
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now - b.firstAt > WINDOW_MS) {
    buckets.set(key, { fails: 1, firstAt: now });
    return;
  }
  b.fails += 1;
  if (b.fails >= MAX_FAILS) {
    b.blockedUntil = now + BLOCK_MS;
  }
}

export function recordLoginSuccess(key: string) {
  buckets.delete(key);
}
