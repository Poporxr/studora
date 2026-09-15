import { NextResponse } from "next/server";

import { requireStudentUser } from "@/lib/auth/current-user";
import { rateLimit } from "@/lib/redis";
import { recordStudentHomeFeedImpressions } from "@/lib/student-home-feed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:home-feed-impressions:${user.id}`,
    limit: 120,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many feed impression events. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    resourceIds?: unknown;
  } | null;
  const resourceIds = Array.isArray(body?.resourceIds)
    ? body.resourceIds.filter((resourceId): resourceId is string => {
        return typeof resourceId === "string" && resourceId.trim().length > 0;
      })
    : [];

  if (resourceIds.length === 0 || resourceIds.length > 20 || resourceIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id))) {
    return NextResponse.json(
      { error: "At least one resource id is required." },
      { status: 400 },
    );
  }

  const result = await recordStudentHomeFeedImpressions({ resourceIds, user });
  if (result.accepted > 0 && !result.stored) return NextResponse.json({ error: "Impression storage unavailable." }, { status: 503 });

  return NextResponse.json({ ok: true, ...result });
}
