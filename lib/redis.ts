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
  | "student-course";

type CacheOptions<T> = {
  key: string;
  scope: CacheScope;
  ttlSeconds: number;
  getFresh: () => Promise<T>;
};

function versionKey(scope: CacheScope) {
  return `studora:cache:v:${scope}`;
}

async function getScopeVersion(scope: CacheScope) {
  if (!redis) return "0";

  try {
    return String((await redis.get<number | string>(versionKey(scope))) ?? "0");
  } catch (error) {
    console.error("Redis cache version read failed", scope, error);
    return "0";
  }
}

export async function cachedJson<T>({
  getFresh,
  key,
  scope,
  ttlSeconds,
}: CacheOptions<T>): Promise<T> {
  if (!redis) return getFresh();

  const version = await getScopeVersion(scope);
  const cacheKey = `studora:cache:${scope}:${version}:${key}`;

  try {
    const cached = await redis.get<T>(cacheKey);
    if (cached !== null && cached !== undefined) return cached;
  } catch (error) {
    console.error("Redis cache read failed", cacheKey, error);
  }

  const fresh = await getFresh();

  try {
    await redis.set(cacheKey, fresh, { ex: ttlSeconds });
  } catch (error) {
    console.error("Redis cache write failed", cacheKey, error);
  }

  return fresh;
}

export async function invalidateCacheScopes(scopes: CacheScope[]) {
  if (!redis) return;

  await Promise.all(
    scopes.map(async (scope) => {
      try {
        await redis.incr(versionKey(scope));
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
