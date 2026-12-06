/**
 * Small sliding-window limiter for the single-instance MVP. The interface is
 * intentionally storage-agnostic so a Redis/Upstash implementation can replace
 * the in-memory bucket store when the app is deployed to multiple instances.
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  consume(key: string): RateLimitResult;
  clear(key?: string): void;
}

interface RateLimiterOptions {
  limit?: number;
  windowMs?: number;
  now?: () => number;
}

export function createRateLimiter({
  limit = 10,
  windowMs = 15 * 60 * 1000,
  now = () => Date.now(),
}: RateLimiterOptions = {}): RateLimiter {
  const buckets = new Map<string, number[]>();

  function prune(key: string, currentTime: number): number[] {
    const cutoff = currentTime - windowMs;
    const active = (buckets.get(key) ?? []).filter((timestamp) => timestamp > cutoff);
    if (active.length === 0) buckets.delete(key);
    else buckets.set(key, active);
    return active;
  }

  return {
    consume(key) {
      const currentTime = now();
      const active = prune(key, currentTime);
      if (active.length >= limit) {
        const oldest = active[0] ?? currentTime;
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - currentTime) / 1000)),
        };
      }

      active.push(currentTime);
      buckets.set(key, active);

      // Bound memory in a long-lived process. This is housekeeping only; it
      // never evicts an active bucket merely to let a request through.
      if (buckets.size > 5000) {
        for (const bucketKey of buckets.keys()) prune(bucketKey, currentTime);
      }

      return { allowed: true, remaining: Math.max(0, limit - active.length), retryAfterSeconds: 0 };
    },
    clear(key) {
      if (key === undefined) buckets.clear();
      else buckets.delete(key);
    },
  };
}

export const voteRateLimiter = createRateLimiter();

/** Best-effort single-process abuse control for anonymous repair-cost reports. */
export const repairCostRateLimiter = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });

/** Best-effort single-process abuse control for the public contact form. */
export const contactRateLimiter = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });
