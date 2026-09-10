import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { syncStoreSubscription } from "@/lib/store-billing";
import { recordStorePayment, storeEventSchema } from "@/lib/store-payment-events";
import { toInputJson } from "@/lib/auth/sync-clerk-user";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const secret = process.env.REVENUECAT_WEBHOOK_AUTH;
  const supplied = request.headers.get("authorization") ?? "";
  if (!secret || Buffer.byteLength(supplied) !== Buffer.byteLength(secret) || !timingSafeEqual(Buffer.from(supplied), Buffer.from(secret))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const payload = await request.json().catch(() => null);
  const parsed = storeEventSchema.safeParse(payload?.event);
  if (!parsed.success) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  const event = parsed.data;
  if (event.type === "TEST") return NextResponse.json({ received: true });
  if (event.environment === "SANDBOX" && process.env.REVENUECAT_ALLOW_SANDBOX !== "true") return NextResponse.json({ received: true, ignored: "sandbox" });
  const identity = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])];
  const ids = [...new Set([...identity, ...(event.transferred_from ?? []), ...(event.transferred_to ?? [])].filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)))];
  const where = { provider_externalId: { provider: "revenuecat", externalId: event.id } };
  try {
    if ((await prisma.webhookEvent.findUnique({ where }))?.processedAt) return NextResponse.json({ received: true, duplicate: true });
    await prisma.webhookEvent.upsert({ where, create: { provider: "revenuecat", externalId: event.id, eventType: event.type, payload: toInputJson(event), attemptCount: 1, lastAttemptAt: new Date() }, update: { attemptCount: { increment: 1 }, lastAttemptAt: new Date() } });
    let paymentRecorded = false;
    for (const id of ids) {
      const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
      if (user) {
        await syncStoreSubscription(user.id);
        if (!paymentRecorded && identity.includes(id)) { await recordStorePayment(id, event); paymentRecorded = true; }
      }
    }
    await prisma.webhookEvent.update({ where, data: { processedAt: new Date(), error: null } });
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[revenuecat-webhook]", { eventId: event.id, error });
    await prisma.webhookEvent.updateMany({ where: { provider: "revenuecat", externalId: event.id }, data: { error: error instanceof Error ? error.message : "Store sync failed" } });
    return NextResponse.json({ error: "Store sync failed. Retry this event." }, { status: 500 });
  }
}
