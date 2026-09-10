import { createHash } from "node:crypto";
import { z } from "zod";
import { PaymentProvider } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getStoreProducts } from "@/lib/store-billing-config";
import { toInputJson } from "@/lib/auth/sync-clerk-user";

export const storeEventSchema = z.object({
  id: z.string().min(1), type: z.string().min(1),
  app_user_id: z.string().optional(), original_app_user_id: z.string().optional(),
  aliases: z.array(z.string()).optional(), transferred_from: z.array(z.string()).optional(), transferred_to: z.array(z.string()).optional(),
  store: z.string().optional(), environment: z.string().optional(), product_id: z.string().optional(),
  transaction_id: z.string().optional(), purchased_at_ms: z.number().finite().optional(), event_timestamp_ms: z.number().finite().optional(),
  currency: z.string().nullable().optional(), price_in_purchased_currency: z.number().finite().nullable().optional(),
  cancel_reason: z.string().optional(),
});
export type StorePaymentEvent = z.infer<typeof storeEventSchema>;

export function storePaymentDetails(event: StorePaymentEvent) {
  const refunded = event.type === "CANCELLATION" && event.cancel_reason === "CUSTOMER_SUPPORT";
  if (!["INITIAL_PURCHASE", "RENEWAL", "REFUND_REVERSED"].includes(event.type) && !refunded) return null;
  if (!event.transaction_id || !event.product_id || !event.purchased_at_ms || !event.event_timestamp_ms) throw new Error("Store transaction identifiers or dates are missing.");
  const provider = event.store === "APP_STORE" ? PaymentProvider.APPLE : event.store === "PLAY_STORE" ? PaymentProvider.GOOGLE : null;
  if (!provider) return null;
  const amountKnown = typeof event.price_in_purchased_currency === "number" && Boolean(event.currency);
  const amountCents = amountKnown ? Math.round(Math.abs(event.price_in_purchased_currency!) * 100) : 0;
  if (!Number.isSafeInteger(amountCents) || amountCents > 2147483647) throw new Error("Invalid store transaction amount.");
  return { provider, amountKnown, amountCents, currency: event.currency ?? "USD", paidAt: new Date(event.purchased_at_ms),
    reference: `store_${createHash("sha256").update(`${event.store}:${event.transaction_id}`).digest("hex")}`,
    status: refunded ? "REFUNDED" as const : "SUCCESSFUL" as const };
}

// Called only by the authenticated webhook, never by the mobile sync endpoint.
// The transaction id deduplicates renewals, refunds, and webhook redelivery.
export async function recordStorePayment(userId: string, event: StorePaymentEvent) {
  if (event.environment === "SANDBOX" && process.env.REVENUECAT_ALLOW_SANDBOX !== "true") return;
  const details = storePaymentDetails(event);
  if (!details) return;
  const mapping = getStoreProducts().find((item) => item.productId === event.product_id && item.store === event.store?.toLowerCase());
  if (!mapping) throw new Error("Store transaction has no configured plan mapping.");
  const plan = await prisma.plan.findUnique({ where: { slug: mapping.planSlug } });
  if (!plan || plan.tier === "FREE") throw new Error("Store transaction plan is unavailable.");
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${details.reference}))`;
    const existing = await tx.payment.findUnique({ where: { reference: details.reference } });
    const previous = existing?.providerPayload as { event_timestamp_ms?: number } | null;
    if (previous?.event_timestamp_ms && previous.event_timestamp_ms > event.event_timestamp_ms!) return;
    const subscription = await tx.subscription.findFirst({ where: { userId, provider: details.provider, planId: plan.id } });
    const status = existing?.status === "REFUNDED" && event.type !== "REFUND_REVERSED" ? "REFUNDED" : details.status;
    await tx.payment.upsert({ where: { reference: details.reference }, create: {
      ...details, status, userId, planId: plan.id, subscriptionId: subscription?.id,
      providerRef: event.transaction_id, channel: event.store, verifiedAt: new Date(), nextVerificationAt: null, providerPayload: toInputJson(event),
    }, update: {
      status, ...(details.amountKnown ? { amountCents: details.amountCents, amountKnown: true, currency: details.currency } : {}),
      verifiedAt: new Date(), providerPayload: toInputJson(event),
    } });
  });
}
