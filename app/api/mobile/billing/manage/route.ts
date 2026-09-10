import { NextResponse } from "next/server";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { getBillingManagementUrl } from "@/lib/billing-management";
import { rateLimit } from "@/lib/redis";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;
  const limited = await rateLimit({ key: `billing-manage:${user.id}`, limit: 10, windowSeconds: 60 });
  if (!limited.allowed) return NextResponse.json({ error: "Please wait before trying again." }, { status: 429 });
  try {
    return NextResponse.json({ url: await getBillingManagementUrl(user.id) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not open subscription management. Please try again or contact support." }, { status: 503 });
  }
}
