import { NextResponse } from "next/server";
import { dispatchDueAdminMessages } from "@/lib/admin-message-dispatcher";

export const runtime = "nodejs";
export const maxDuration = 60;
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

  const result = await dispatchDueAdminMessages({
    messageLimit: Number(process.env.ADMIN_MESSAGE_DISPATCH_LIMIT ?? 5),
    recipientBatchSize: Number(
      process.env.ADMIN_MESSAGE_RECIPIENT_BATCH_SIZE ?? 20,
    ),
  });

  return NextResponse.json(result);
}

export async function GET(request: Request) {
  return handleCronRequest(request);
}

export async function POST(request: Request) {
  return handleCronRequest(request);
}
