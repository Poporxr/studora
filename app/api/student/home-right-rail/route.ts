import { NextResponse } from "next/server";

import {
  createStudentHomeTiming,
  getStudentHomeRightRailData,
  logStudentHomeTiming,
} from "@/lib/student-home-feed";

export const dynamic = "force-dynamic";

export async function GET() {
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
