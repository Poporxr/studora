import { NextResponse } from "next/server";

import {
  createStudentHomeTiming,
  getStudentHomeFeedPage,
  logStudentHomeTiming,
  type StudentHomeFeedTab,
} from "@/lib/student-home-feed";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import { isFeedCursor } from "@/lib/feed-cursor";

export const dynamic = "force-dynamic";

const tabs = new Set<StudentHomeFeedTab>(["for-you", "my-university", "across-universities"]);

export async function GET(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:home-feed:${user.id}`,
    limit: 90,
    message: "Too many feed requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const timing = createStudentHomeTiming();
  const responseStart = performance.now();
  const { searchParams } = new URL(request.url);
  const tabParam = searchParams.get("tab") ?? "for-you";

  if (!tabs.has(tabParam as StudentHomeFeedTab)) {
    return NextResponse.json({ error: "Invalid feed tab." }, { status: 400 });
  }

  const limitParam = Number(searchParams.get("limit") ?? "12");
  const cursor = searchParams.get("cursor");
  if (!Number.isInteger(limitParam) || limitParam < 1 || limitParam > 20 || (cursor && !isFeedCursor(cursor))) {
    return NextResponse.json({ error: "Invalid feed pagination." }, { status: 400 });
  }
  const includeSeen = searchParams.get("includeSeen") === "1";
  const data = await getStudentHomeFeedPage({
    cursor,
    includeSeen,
    limit: Number.isFinite(limitParam) ? limitParam : undefined,
    timing,
    tab: tabParam as StudentHomeFeedTab,
  });
  timing.record({
    detail: `api:${tabParam}`,
    durationMs: performance.now() - responseStart,
    phase: "response",
  });
  logStudentHomeTiming("api/home-feed", timing);

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
