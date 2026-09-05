import { PlanTier, SubscriptionStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

const PRO_BADGE_STATUSES = [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING];
const PRO_BADGE_PLAN_TIERS = [PlanTier.PREMIUM];

export async function getProSubscriptionBadgeUserIds(userIds: string[]) {
  const uniqueUserIds = Array.from(new Set(userIds.filter(Boolean)));
  if (uniqueUserIds.length === 0) return new Set<string>();

  const subscriptions = await prisma.subscription.findMany({
    where: {
      userId: { in: uniqueUserIds },
      status: { in: PRO_BADGE_STATUSES },
      plan: {
        OR: [{ subscriptionBadgeEnabled: true }, { tier: { in: PRO_BADGE_PLAN_TIERS } }],
      },
    },
    select: { userId: true },
  });

  return new Set(subscriptions.map((subscription) => subscription.userId));
}
