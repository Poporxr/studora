import { SubscriptionStatus, type Prisma } from "@/app/generated/prisma/client";

export const SUBSCRIPTION_GRACE_DAYS = 5;
const DAY_MS = 86_400_000;

// A canceled renewal keeps access through the paid period. Studora grants
// five days to resolve a missed Paystack renewal; Paystack does not retry it.
export function entitledSubscriptionWhere(now = new Date()): Prisma.SubscriptionWhereInput {
  return {
    OR: [
      { status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING, SubscriptionStatus.CANCELED, SubscriptionStatus.PAST_DUE] }, currentPeriodEnd: { gt: now } },
      { provider: "PAYSTACK", status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING, SubscriptionStatus.PAST_DUE] }, canceledAt: null,
        currentPeriodEnd: { gt: new Date(now.getTime() - SUBSCRIPTION_GRACE_DAYS * DAY_MS), lte: now } },
      // Existing manually granted plans may intentionally have no end date.
      { provider: "MANUAL", status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] }, currentPeriodEnd: null },
    ],
  };
}

export const subscriptionOrder: Prisma.SubscriptionOrderByWithRelationInput[] = [
  { plan: { tier: "desc" } }, { currentPeriodEnd: "desc" }, { createdAt: "desc" }, { id: "asc" },
];

export function subscriptionState(subscription: {
  status: string; canceledAt: Date | null; currentPeriodEnd: Date | null;
} | null, now = new Date()) {
  if (!subscription) return "free" as const;
  if (subscription.canceledAt || subscription.status === "CANCELED") return "ending" as const;
  if (subscription.status === "PAST_DUE" || (subscription.currentPeriodEnd && subscription.currentPeriodEnd <= now)) return "past_due" as const;
  if (subscription.status === "TRIALING") return "trialing" as const;
  return "active" as const;
}

export function subscriptionAccessUntil(subscription: { currentPeriodEnd: Date | null; canceledAt: Date | null; status: string; provider?: string | null }) {
  if (!subscription.currentPeriodEnd) return null;
  if (subscription.canceledAt || subscription.status === "CANCELED" || subscription.provider !== "PAYSTACK") return subscription.currentPeriodEnd;
  return new Date(subscription.currentPeriodEnd.getTime() + SUBSCRIPTION_GRACE_DAYS * DAY_MS);
}
