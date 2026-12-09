type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const bucket = { count: 1, resetAt: now + windowMs };
    buckets.set(key, bucket);
    return { ok: true, remaining: limit - 1, resetAt: bucket.resetAt };
  }
  if (existing.count >= limit) {
    return { ok: false, remaining: 0, resetAt: existing.resetAt };
  }
  existing.count += 1;
  return { ok: true, remaining: limit - existing.count, resetAt: existing.resetAt };
}

export function rateLimitOrThrow(key: string, limit: number, windowMs: number, message = 'Слишком много запросов. Попробуйте позже.') {
  const result = rateLimit(key, limit, windowMs);
  if (!result.ok) {
    const err = new Error(message) as Error & { status?: number; resetAt?: number };
    err.status = 429;
    err.resetAt = result.resetAt;
    throw err;
  }
}
