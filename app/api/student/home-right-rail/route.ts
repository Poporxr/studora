import { NextResponse } from "next/server";

import {
  createStudentHomeTiming,
  getStudentHomeRightRailData,
  logStudentHomeTiming,
} from "@/lib/student-home-feed";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:home-right-rail:${user.id}`,
    limit: 40,
    message: "Too many dashboard requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const timing = createStudentHomeTiming();
  const responseStart = performance.now();
  const rightRail = await getStudentHomeRightRailData({ timing });
  timing.record({
    detail: "api:right-rail",
    durationMs: performance.now() - responseStart,
    phase: "response",
  });
  logStudentHomeTiming("api/home-right-rail", timing);

  return NextResponse.json(
    { rightRail },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
