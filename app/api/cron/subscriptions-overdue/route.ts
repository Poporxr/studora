import { NextResponse } from "next/server";

import { processOverdueSubscriptions } from "@/lib/subscription-overdue-processor";

export const runtime = "nodejs";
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

  const result = await processOverdueSubscriptions({
    batchSize: Number(process.env.SUBSCRIPTION_OVERDUE_BATCH_SIZE ?? 100),
  });

  return NextResponse.json(result);
}

export async function GET(request: Request) {
  return handleCronRequest(request);
}

export async function POST(request: Request) {
  return handleCronRequest(request);
}
