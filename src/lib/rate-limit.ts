import "server-only";

/**
 * Lightweight in-memory fixed-window rate limiter.
 *
 * NOTE: state lives in the process, so this is best-effort per server instance.
 * For horizontally-scaled / serverless deployments, back this with Redis
 * (e.g. Upstash) — the call sites only depend on the `checkRateLimit` shape.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

export function checkRateLimit(
  key: string,
  max: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { success: true, remaining: max - 1, resetAt };
  }

  if (existing.count >= max) {
    return { success: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    success: true,
    remaining: max - existing.count,
    resetAt: existing.resetAt,
  };
}

// Periodically evict expired buckets to bound memory.
if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }, 60_000);
  // Don't keep the event loop alive for cleanup.
  timer.unref?.();
}
