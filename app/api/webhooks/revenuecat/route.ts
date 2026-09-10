import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { syncStoreSubscription } from "@/lib/store-billing";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const secret = process.env.REVENUECAT_WEBHOOK_AUTH;
  const supplied = request.headers.get("authorization") ?? "";
  if (!secret || Buffer.byteLength(supplied) !== Buffer.byteLength(secret) || !timingSafeEqual(Buffer.from(supplied), Buffer.from(secret))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const payload = await request.json().catch(() => null) as { event?: { id?: string; type?: string; app_user_id?: string; transferred_from?: string[]; transferred_to?: string[] } } | null;
  if (!payload?.event?.id) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  if (payload.event.type === "TEST") return NextResponse.json({ received: true });
  const event = payload.event;
  const ids = [...new Set([event.app_user_id, ...(event.transferred_from ?? []), ...(event.transferred_to ?? [])].filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)))];
  try {
    for (const id of ids) {
      const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
      if (user) await syncStoreSubscription(user.id);
    }
    return NextResponse.json({ received: true });
  } catch { return NextResponse.json({ error: "Store sync failed. Retry this event." }, { status: 500 }); }
}
