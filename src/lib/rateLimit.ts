interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();
const inFlightLocks = new Set<string>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Simple server-side sliding-window rate limiter for AI endpoints.
 */
export function checkRateLimit(
  userId: string,
  action: string,
  maxRequests = 8,
  windowMs = 60_000
): RateLimitResult {
  const key = `${userId}:${action}`;
  const now = Date.now();
  const bucket = rateBuckets.get(key) ?? { timestamps: [] };
  const active = bucket.timestamps.filter((ts) => now - ts < windowMs);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    rateBuckets.set(key, { timestamps: active });
    return { allowed: false, retryAfterSeconds };
  }

  active.push(now);
  rateBuckets.set(key, { timestamps: active });
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Prevents duplicate concurrent submissions by the same user on an action.
 */
export function acquireActionLock(userId: string, action: string): boolean {
  const key = `${userId}:${action}`;
  if (inFlightLocks.has(key)) {
    return false;
  }
  inFlightLocks.add(key);
  return true;
}

export function releaseActionLock(userId: string, action: string): void {
  inFlightLocks.delete(`${userId}:${action}`);
}
