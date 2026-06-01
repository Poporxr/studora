import { NextResponse } from "next/server";

import { requireStudentUser } from "@/lib/auth/current-user";
import { rateLimit } from "@/lib/redis";
import { getStudentBookmarksPageData } from "@/app/(student)/student/_components/student-bookmarks-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:bookmarks:${user.id}`,
    limit: 90,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many bookmark requests. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const limitParam = Number(searchParams.get("limit") ?? "12");
  const data = await getStudentBookmarksPageData({
    cursor,
    limit: Number.isFinite(limitParam) ? limitParam : undefined,
  });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
