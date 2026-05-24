// app/api/test-institutions/route.ts

import { NextResponse } from "next/server";

import { checkApiRateLimit, getRateLimitIpKey } from "@/lib/api-rate-limit";

export async function GET(request: Request) {
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:nigerian-institutions:${getRateLimitIpKey(request)}`,
    limit: 30,
    message: "Too many institution requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const res = await fetch(
    "https://nigerian-universities-mauve.vercel.app/api/v1/institutions?page=1&limit=100",
    {
      headers: {
        "X-API-Key": process.env.NEXT_PUBLIC_UNIVERSTIES_API_KEY!,
      },
    }
  );

  const data = await res.json();

  return NextResponse.json(data);
}
