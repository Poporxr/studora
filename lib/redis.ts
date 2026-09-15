import { Redis } from "@upstash/redis";

const redisUrl = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const redisToken =
  process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

export const redis =
  redisUrl && redisToken
    ? new Redis({
        token: redisToken,
        url: redisUrl,
      })
    : null;

type CacheScope =
  | "student-home"
  | "student-search"
  | "student-post"
  | "student-resource"
  | "student-course"
  | "mobile-search";

type CacheOptions<T> = {
  key: string;
  ownerId?: string;
  onTiming?: (event: {
    durationMs: number;
    phase: "redis-version" | "redis-read" | "redis-write";
    status: "hit" | "miss" | "ok" | "error" | "skipped";
  }) => void;
  scope: CacheScope;
  ttlSeconds: number;
  versioned?: boolean;
  getFresh: () => Promise<T>;
};

function versionKey(scope: CacheScope, ownerId?: string) {
  return `studora:cache:v:${scope}${ownerId ? `:user:${ownerId}` : ""}`;
}

async function getScopeVersion(scope: CacheScope, ownerId?: string) {
  if (!redis) return "0";

  try {
    return String((await redis.get<number | string>(versionKey(scope, ownerId))) ?? "0");
  } catch (error) {
    console.error("Redis cache version read failed", scope, error);
    return null;
  }
}

export async function cachedJson<T>({
  getFresh,
  key,
  ownerId,
  onTiming,
  scope,
  ttlSeconds,
  versioned = true,
}: CacheOptions<T>): Promise<T> {
  if (!redis) {
    onTiming?.({
      durationMs: 0,
      phase: "redis-read",
      status: "skipped",
    });
    return getFresh();
  }

  const versionStart = performance.now();
  const [version, ownerVersion] = await Promise.all([
    versioned ? getScopeVersion(scope) : Promise.resolve("ttl"),
    ownerId ? getScopeVersion(scope, ownerId) : Promise.resolve("shared"),
  ]);
  // Never resurrect version-zero data when an invalidation-version read fails.
  if (version === null || ownerVersion === null) return getFresh();
  onTiming?.({
    durationMs: versioned ? performance.now() - versionStart : 0,
    phase: "redis-version",
    status: versioned ? "ok" : "skipped",
  });
  const cacheKey = `studora:cache:${scope}:${version}:${ownerId ?? "shared"}:${ownerVersion}:${key}`;

  try {
    const readStart = performance.now();
    const cached = await redis.get<T>(cacheKey);
    onTiming?.({
      durationMs: performance.now() - readStart,
      phase: "redis-read",
      status: cached !== null && cached !== undefined ? "hit" : "miss",
    });
    if (cached !== null && cached !== undefined) return cached;
  } catch (error) {
    onTiming?.({
      durationMs: 0,
      phase: "redis-read",
      status: "error",
    });
    console.error("Redis cache read failed", cacheKey, error);
  }

  const fresh = await getFresh();

  try {
    const writeStart = performance.now();
    await redis.set(cacheKey, fresh, { ex: ttlSeconds });
    onTiming?.({
      durationMs: performance.now() - writeStart,
      phase: "redis-write",
      status: "ok",
    });
  } catch (error) {
    onTiming?.({
      durationMs: 0,
      phase: "redis-write",
      status: "error",
    });
    console.error("Redis cache write failed", cacheKey, error);
  }

  return fresh;
}

export async function invalidateCacheScopes(scopes: CacheScope[], ownerId?: string) {
  if (!redis) return;

  await Promise.all(
    scopes.map(async (scope) => {
      try {
        await redis.incr(versionKey(scope, ownerId));
      } catch (error) {
        console.error("Redis cache invalidation failed", scope, error);
      }
    }),
  );
}

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
};

export async function rateLimit({
  key,
  limit,
  windowSeconds,
}: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  if (!redis) {
    return {
      allowed: true,
      limit,
      remaining: limit,
      resetSeconds: windowSeconds,
    };
  }

  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, windowSeconds);
  }

  const ttl = await redis.ttl(key);
  const remaining = Math.max(limit - count, 0);

  return {
    allowed: count <= limit,
    limit,
    remaining,
    resetSeconds: ttl > 0 ? ttl : windowSeconds,
  };
}
export default redis;
