import { randomUUID } from "crypto";
import prisma from "@/lib/prisma";
import { entitledSubscriptionWhere } from "@/lib/subscription-policy";

export class BillingConflict extends Error {}

// Web and mobile reserve checkout under the same user lock. A second tap,
// device or tab cannot create a competing pending purchase.
export async function reserveBillingCheckout(userId: string, plan: { id: string; priceCents: number; currency: string }) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const subscription = await tx.subscription.findFirst({ where: { userId, ...entitledSubscriptionWhere() } });
    if (subscription) throw new BillingConflict("Manage your existing subscription before starting another plan. Your paid access remains available until its end date.");
    const pending = await tx.payment.findFirst({ where: { userId, status: "PENDING" } });
    if (pending) throw new BillingConflict("You have a payment awaiting confirmation. Open Billing and check its status before paying again.");
    return tx.payment.create({ data: { userId, planId: plan.id, provider: "PAYSTACK", status: "PENDING", amountCents: plan.priceCents, currency: plan.currency, reference: `studora_${randomUUID()}` } });
  });
}
