import { NextResponse } from "next/server";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { syncStoreSubscription } from "@/lib/store-billing";
import { getStudentBillingData, toMobileBillingPayload } from "@/lib/student-billing-data";
import { rateLimit } from "@/lib/redis";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;
  const limited = await rateLimit({ key: `store-sync:${user.id}`, limit: 15, windowSeconds: 60 });
  if (!limited.allowed) return NextResponse.json({ error: "Please wait before checking purchases again." }, { status: 429 });
  try {
    await syncStoreSubscription(user.id);
    return NextResponse.json(toMobileBillingPayload(await getStudentBillingData(user.id)), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Your store purchase could not be verified yet. Restore purchases or try again shortly; do not purchase again." }, { status: 503 });
  }
}
