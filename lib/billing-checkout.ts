import { randomUUID } from "crypto";
import prisma from "@/lib/prisma";
import { entitledSubscriptionWhere } from "@/lib/subscription-policy";
import { disableSubscription, fetchSubscription } from "@/lib/paystack";

export class BillingConflict extends Error {}

// Web and mobile reserve checkout under the same user lock. A second tap,
// device or tab cannot create a competing pending purchase.
export async function reserveBillingCheckout(userId: string, plan: { id: string; priceCents: number; currency: string }) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    if (await tx.billingCheckoutReservation.findUnique({ where: { userId } })) throw new BillingConflict("A store checkout is awaiting confirmation. Open Billing and restore purchases before starting another payment.");
    const subscriptions = await tx.subscription.findMany({ where: { userId, OR: [entitledSubscriptionWhere(), { provider: "PAYSTACK", providerSubscriptionId: { not: null }, canceledAt: null }] } });
    if (subscriptions.length > 1) throw new BillingConflict("Multiple subscriptions need attention. Manage them in Billing before purchasing.");
    const subscription = subscriptions[0];
    const pending = await tx.payment.findFirst({ where: { userId, status: "PENDING" } });
    if (pending) throw new BillingConflict("You have a payment awaiting confirmation. Open Billing and check its status before paying again.");
    if (subscription) {
      const canRestart = subscription.provider === "PAYSTACK" && subscription.planId === plan.id && subscription.currentPeriodEnd && subscription.currentPeriodEnd <= new Date() && !subscription.canceledAt && subscription.providerSubscriptionId;
      if (!canRestart) throw new BillingConflict("Manage your existing subscription before starting another plan. Your paid access remains available until its end date.");
      const previous = await fetchSubscription(subscription.providerSubscriptionId!);
      if (!["cancelled", "complete", "non-renewing"].includes(previous.status)) await disableSubscription({ code: previous.subscription_code, emailToken: previous.email_token });
      await tx.subscription.update({ where: { id: subscription.id }, data: { canceledAt: new Date(), status: "CANCELED" } });
    }
    return tx.payment.create({ data: { userId, planId: plan.id, provider: "PAYSTACK", status: "PENDING", amountCents: plan.priceCents, currency: plan.currency, reference: `studora_${randomUUID()}` } });
  }, { timeout: 50_000 });
}

export async function reserveStoreCheckout(userId: string, planSlug: string, provider: "APPLE" | "GOOGLE") {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    if (await tx.subscription.findFirst({ where: { userId, OR: [entitledSubscriptionWhere(), { provider: "PAYSTACK", providerSubscriptionId: { not: null }, canceledAt: null }] } }) || await tx.payment.findFirst({ where: { userId, status: "PENDING" } })) throw new BillingConflict("An existing subscription or pending payment must be resolved before purchasing.");
    if (await tx.billingCheckoutReservation.findUnique({ where: { userId } })) throw new BillingConflict("Store checkout is already in progress. Open Billing to check it.");
    return tx.billingCheckoutReservation.create({ data: { userId, planSlug, provider } });
  });
}
