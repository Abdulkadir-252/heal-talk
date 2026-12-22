// A small fixed-window rate limiter kept in memory. Enough for one server instance;
// several instances would share the counts in Redis instead.
// DISABLE_RATE_LIMITS=1 is for automated test runs only, where every request comes from one address.
export function createLimiter(opts: { limit: number; windowMs: number }) {
  const disabled = process.env.DISABLE_RATE_LIMITS === "1";
  const hits = new Map<string, { count: number; resetAt: number }>();
  return function check(key: string, now = Date.now()): { ok: boolean; retryAfterSec: number } {
    if (disabled) return { ok: true, retryAfterSec: 0 };
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + opts.windowMs });
      return { ok: true, retryAfterSec: 0 };
    }
    entry.count += 1;
    if (entry.count > opts.limit) return { ok: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
    return { ok: true, retryAfterSec: 0 };
  };
}
