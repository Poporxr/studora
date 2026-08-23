import { NextResponse } from "next/server";

import { finalizeHiveCallback } from "@/lib/moderation/reviews";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request) {
  const expected = process.env.HIVE_CALLBACK_SECRET;
  if (!expected) return false;
  const actual = request.headers.get("x-hive-callback-secret") ?? request.headers.get("x-studora-callback-secret");
  return actual === expected;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = await request.json();
    await finalizeHiveCallback(payload);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[hive-callback]", error);
    return NextResponse.json({ error: "Callback could not be processed." }, { status: 400 });
  }
}

