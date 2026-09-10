import { PlanTier, SubscriptionStatus, type Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { entitledSubscriptionWhere, subscriptionOrder } from "@/lib/subscription-policy";

/**
 * PAST_DUE counts as still-entitled — Paystack sets this status while it's
 * still retrying a failed card charge (see handlePaymentFailed in the
 * webhook handler), not once it's given up. Revoking paid features the
 * moment a single charge attempt fails, before the retry window even
 * completes, is needlessly harsh and inconsistent with how the subscription
 * settings page already treats PAST_DUE (as "still your plan, payment
 * needs attention" rather than "downgraded"). Only CANCELED/EXPIRED
 * actually revoke access.
 *
 * This was previously duplicated ad hoc across ~6 call sites with two
 * different status sets ([ACTIVE, TRIALING] in some, plus PAST_DUE in
 * others) — a real bug where a payment-retry user was treated as paid on
 * one screen and free on another. Every check should go through this file
 * instead of re-deriving its own status array.
 */
export const ENTITLED_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  SubscriptionStatus.ACTIVE,
  SubscriptionStatus.TRIALING,
  SubscriptionStatus.PAST_DUE,
];

const entitledSubscriptionInclude = {
  plan: true,
} satisfies Prisma.SubscriptionInclude;

export type EntitledSubscription = Prisma.SubscriptionGetPayload<{ include: typeof entitledSubscriptionInclude }>;

/**
 * The single source of truth for "does this user currently have paid-tier
 * entitlement." Every tool-access gate and every page that needs a user's
 * current plan should call this instead of duplicating the
 * findFirst+status-array pattern.
 */
export async function getEntitledSubscription(userId: string): Promise<EntitledSubscription | null> {
  return prisma.subscription.findFirst({
    where: { userId, ...entitledSubscriptionWhere() },
    orderBy: subscriptionOrder,
    include: entitledSubscriptionInclude,
  });
}

/**
 * Resolves a user's effective plan tier. Free is never a value stored
 * per-user — a user with zero (or no longer entitled) subscription rows is
 * simply FREE by default, matching how every read path in this codebase
 * already treats "no active subscription" (the seeded FREE Plan catalog row
 * exists only for its display copy/limits, never as a real user
 * entitlement).
 */
export async function resolveUserTier(userId: string): Promise<PlanTier> {
  const subscription = await getEntitledSubscription(userId);
  return subscription?.plan.tier ?? PlanTier.FREE;
}

/** Convenience boolean for call sites that only need "is this user on any paid tier" without the full subscription/plan row. */
export async function isPaidUser(userId: string): Promise<boolean> {
  const tier = await resolveUserTier(userId);
  return tier !== PlanTier.FREE;
}
