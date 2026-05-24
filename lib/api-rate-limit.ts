import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/redis";

export async function checkApiRateLimit({
  key,
  limit,
  message,
  windowSeconds,
}: {
  key: string;
  limit: number;
  message: string;
  windowSeconds: number;
}) {
  const result = await rateLimit({ key, limit, windowSeconds });

  if (result.allowed) {
    return null;
  }

  return NextResponse.json(
    { error: message },
    {
      headers: { "Retry-After": String(result.resetSeconds) },
      status: 429,
    },
  );
}

export function getRateLimitIpKey(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}
