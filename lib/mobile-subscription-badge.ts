import prisma from "@/lib/prisma";
import { entitledSubscriptionWhere, subscriptionOrder } from "@/lib/subscription-policy";


export async function getProSubscriptionBadgeUserIds(userIds: string[]) {
  const uniqueUserIds = Array.from(new Set(userIds.filter(Boolean)));
  if (uniqueUserIds.length === 0) return new Set<string>();

  const subscriptions = await prisma.subscription.findMany({
    where: {
      userId: { in: uniqueUserIds },
      ...entitledSubscriptionWhere(),
    },
    orderBy: subscriptionOrder,
    distinct: ["userId"],
    select: { userId: true, plan: { select: { subscriptionBadgeEnabled: true } } },
  });

  return new Set(subscriptions.filter((subscription) => subscription.plan.subscriptionBadgeEnabled).map((subscription) => subscription.userId));
}
