import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { BillingConflict, reserveStoreCheckout } from "@/lib/billing-checkout";
import { getStoreProducts, storeBillingConfigured } from "@/lib/store-billing-config";
import { syncStoreSubscription } from "@/lib/store-billing";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

export const runtime = "nodejs";
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reserve"), planSlug: z.string().min(1), store: z.enum(["app_store", "play_store"]) }),
  z.object({ action: z.literal("cancel"), reservationId: z.string().uuid() }),
]);

export async function POST(request: Request) {
  const { user, errorResponse } = await requireMobileStudentUser(request);
  if (errorResponse) return errorResponse;
  const limited = await rateLimit({ key: `store-checkout:${user.id}`, limit: 15, windowSeconds: 60 });
  if (!limited.allowed) return NextResponse.json({ error: "Please wait before starting checkout again." }, { status: 429 });
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  if (!storeBillingConfigured()) return NextResponse.json({ error: "Store purchases are not available yet." }, { status: 503 });
  try {
    await syncStoreSubscription(user.id);
    const data = parsed.data;
    if (data.action === "cancel") {
      // Only the initiating SDK flow may release its reservation after an
      // explicit userCancelled result. Unknown/deferred results keep it open.
      await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
        await tx.billingCheckoutReservation.deleteMany({ where: { id: data.reservationId, userId: user.id } });
      });
      return NextResponse.json({ canceled: true });
    }
    const mapping = getStoreProducts().find((item) => item.planSlug === data.planSlug && item.store === data.store);
    const plan = await prisma.plan.findUnique({ where: { slug: data.planSlug } });
    if (!mapping || !plan?.isActive || plan.tier === "FREE") return NextResponse.json({ error: "This store plan is unavailable." }, { status: 400 });
    const reservation = await reserveStoreCheckout(user.id, plan.slug, data.store === "app_store" ? "APPLE" : "GOOGLE");
    return NextResponse.json({ reservationId: reservation.id }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof BillingConflict) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("[store-checkout]", error);
    return NextResponse.json({ error: "Could not confirm checkout availability. Open Billing before trying again." }, { status: 503 });
  }
}
