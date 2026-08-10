import { NextResponse } from "next/server";

import { requireMobileStudentUser } from "@/lib/mobile-auth";
import {
  getStudentBillingData,
  toMobileBillingPayload,
} from "@/lib/student-billing-data";
import { rateLimit } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { user, errorResponse } = await requireMobileStudentUser(request);
    if (errorResponse) return errorResponse;

    const limit = await rateLimit({
      key: `studora:ratelimit:mobile-me-billing:${user.id}`,
      limit: 60,
      windowSeconds: 60,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many billing requests. Try again shortly." },
        { headers: { "Retry-After": String(limit.resetSeconds) }, status: 429 },
      );
    }

    const data = await getStudentBillingData(user.id);
    return NextResponse.json(toMobileBillingPayload(data), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[mobile-me-billing]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
