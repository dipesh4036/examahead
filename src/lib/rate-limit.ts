import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";

const WINDOW_MS = 60_000;
const MAX_BUCKETS = 2000;

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/**
 * In-memory sliding-window rate limiter (used as fallback when DB is unconfigured).
 */
export function checkRateLimit(
  key: string,
  limit = 60,
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      const firstKey = buckets.keys().next().value;
      if (firstKey) buckets.delete(firstKey);
    }
    const next: Bucket = { count: 1, resetAt: now + WINDOW_MS };
    buckets.set(key, next);
    return { allowed: true, remaining: limit - 1, resetAt: next.resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: limit - existing.count,
    resetAt: existing.resetAt,
  };
}

/**
 * Distributed, serverless-compatible PostgreSQL rate limiter backed by ApiRateLimitBucket.
 */
export async function checkDistributedRateLimit(
  key: string,
  limit = 60,
  windowMs = WINDOW_MS,
): Promise<{ allowed: boolean; remaining: number }> {
  if (!isDatabaseConfigured()) {
    const res = checkRateLimit(key, limit);
    return { allowed: res.allowed, remaining: res.remaining };
  }

  const resetAt = new Date(Date.now() + windowMs);
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "ApiRateLimitBucket" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE
      SET "count" = CASE
        WHEN "ApiRateLimitBucket"."resetAt" < NOW() THEN 1
        ELSE "ApiRateLimitBucket"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "ApiRateLimitBucket"."resetAt" < NOW() THEN ${resetAt}
        ELSE "ApiRateLimitBucket"."resetAt"
      END
    RETURNING "count"
  `;
  const count = rows[0]?.count ?? 1;
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
  };
}
