import { NextResponse } from "next/server";

import { recoverPendingPaystackPayments } from "@/lib/paystack-finalize";
import { reconcileSubscriptionExpiry } from "@/lib/billing-reconciliation";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return false;
  }

  return request.headers.get("authorization") === `Bearer ${cronSecret}`;
}

async function handleCronRequest(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await recoverPendingPaystackPayments({ limit: 10 });
  const subscriptions = await reconcileSubscriptionExpiry();

  return NextResponse.json({ ...result, subscriptions });
}

export async function GET(request: Request) {
  return handleCronRequest(request);
}

export async function POST(request: Request) {
  return handleCronRequest(request);
}
