import { PaymentProvider } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getStoreProducts, storeBillingConfigured } from "@/lib/store-billing-config";
import { applySageDowngradeGracePeriodForUser } from "@/lib/subscription-downgrade";
import { entitledSubscriptionWhere } from "@/lib/subscription-policy";

type StoreSubscription = {
  store: string; expires_date: string | null; purchase_date: string;
  grace_period_expires_date?: string | null; unsubscribe_detected_at?: string | null;
  billing_issues_detected_at?: string | null; is_sandbox?: boolean;
};

// Purchases and restores only request a refresh. Access is derived from the
// authenticated RevenueCat API, never from client-supplied receipts or tiers.
export async function syncStoreSubscription(userId: string) {
  if (!storeBillingConfigured()) throw new Error("Store billing is not configured.");
  return prisma.$transaction(async (tx) => {
    // Fetch inside the lock so an older response cannot overwrite a newer sync.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const response = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${process.env.REVENUECAT_SECRET_KEY}`, "Content-Type": "application/json" },
      cache: "no-store", signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error("Could not verify store purchases.");
    const payload = await response.json() as { subscriber?: { subscriptions?: Record<string, StoreSubscription> } };
    if (!payload.subscriber?.subscriptions || typeof payload.subscriber.subscriptions !== "object") throw new Error("Invalid store response.");
    const mappings = getStoreProducts();
    const now = new Date();
    const synchronized: string[] = [];
    for (const [productId, purchase] of Object.entries(payload.subscriber.subscriptions)) {
      const mapping = mappings.find((item) => item.productId === productId && item.store === purchase.store);
      if (!mapping || (purchase.is_sandbox && process.env.REVENUECAT_ALLOW_SANDBOX !== "true")) continue;
      const plan = await tx.plan.findUnique({ where: { slug: mapping.planSlug } });
      if (!plan || plan.tier === "FREE") continue;
      const expires = new Date(purchase.grace_period_expires_date ?? purchase.expires_date ?? "");
      const started = new Date(purchase.purchase_date);
      if (Number.isNaN(expires.getTime()) || Number.isNaN(started.getTime())) throw new Error("Invalid store subscription dates.");
      const provider = purchase.store === "app_store" ? PaymentProvider.APPLE : PaymentProvider.GOOGLE;
      const providerSubscriptionId = `rc:${userId}:${productId}`;
      synchronized.push(providerSubscriptionId);
      const canceledAt = purchase.unsubscribe_detected_at ? new Date(purchase.unsubscribe_detected_at) : null;
      const status = expires <= now ? "EXPIRED" as const : purchase.billing_issues_detected_at ? "PAST_DUE" as const : canceledAt ? "CANCELED" as const : "ACTIVE" as const;
      const existing = await tx.subscription.findFirst({ where: { userId, provider, providerSubscriptionId } });
      const data = { planId: plan.id, provider, providerSubscriptionId, providerCustomerId: userId,
        currentPeriodStart: started, currentPeriodEnd: expires, canceledAt, status };
      if (existing) await tx.subscription.update({ where: { id: existing.id }, data });
      else await tx.subscription.create({ data: { ...data, userId } });
    }
    await tx.subscription.updateMany({ where: { userId, provider: { in: [PaymentProvider.APPLE, PaymentProvider.GOOGLE] },
      providerSubscriptionId: { notIn: synchronized }, status: { not: "EXPIRED" } }, data: { status: "EXPIRED", currentPeriodEnd: now } });
    await applySageDowngradeGracePeriodForUser(userId, tx, now);
    if (await tx.subscription.findFirst({ where: { userId, provider: { in: ["APPLE", "GOOGLE"] }, ...entitledSubscriptionWhere(now) } })) {
      await tx.billingCheckoutReservation.deleteMany({ where: { userId } });
    }
    return { synced: true };
  }, { timeout: 20_000, maxWait: 10_000 });
}
