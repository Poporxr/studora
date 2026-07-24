import { randomUUID } from "crypto";

import redis from "@/lib/redis";

const CACHE_TTL_SECONDS = 7200; // 2 hours

export async function saveTemporaryPdfContext(chunks: unknown[], sections: unknown[], summaries: unknown[]) {
  const sessionId = randomUUID();
  
  if (!redis) {
    throw new Error("Redis is not available");
  }
  
  await redis.set(
    `temp-pdf:${sessionId}`,
    JSON.stringify({ chunks, sections, summaries }),
    { ex: CACHE_TTL_SECONDS }
  );
  
  return sessionId;
}

export async function getTemporaryPdfContext(sessionId: string) {
  if (!redis) {
    throw new Error("Redis is not available");
  }

  const data = await redis.get<string>(`temp-pdf:${sessionId}`);
  
  if (!data) return null;
  
  try {
    return typeof data === "string" ? JSON.parse(data) : data;
  } catch (err) {
    console.error("Failed to parse temporary PDF context", err);
    return null;
  }
}
