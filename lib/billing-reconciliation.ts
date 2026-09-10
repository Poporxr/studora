import prisma from "@/lib/prisma";
import { entitledSubscriptionWhere, SUBSCRIPTION_GRACE_DAYS } from "@/lib/subscription-policy";
import { getEntitledSubscription } from "@/lib/subscription";
import { SAGE_FREE_RETENTION_DAYS } from "@/lib/sage-retention";

export async function reconcileSubscriptionExpiry(now = new Date()) {
  const cutoff = new Date(now.getTime() - SUBSCRIPTION_GRACE_DAYS * 86_400_000);
  const candidates = await prisma.subscription.findMany({ where: {
    status: { in: ["ACTIVE", "TRIALING", "PAST_DUE", "CANCELED"] },
    NOT: entitledSubscriptionWhere(now),
  }, orderBy: { updatedAt: "asc" }, take: 100, select: { id: true, userId: true } });
  let expired = 0;
  for (const candidate of candidates) {
    const result = await prisma.subscription.updateMany({ where: { id: candidate.id, status: { not: "EXPIRED" }, NOT: entitledSubscriptionWhere(now) }, data: { status: "EXPIRED" } });
    expired += result.count;
    if (result.count && !await getEntitledSubscription(candidate.userId)) {
      await prisma.sageChatSession.updateMany({ where: { expiresAt: null, toolSession: { userId: candidate.userId, deletedAt: null } }, data: { expiresAt: new Date(now.getTime() + SAGE_FREE_RETENTION_DAYS * 86_400_000) } });
    }
  }
  await prisma.subscription.updateMany({ where: { provider: "PAYSTACK", status: { in: ["ACTIVE", "TRIALING"] }, canceledAt: null, currentPeriodEnd: { lte: now, gt: cutoff } }, data: { status: "PAST_DUE" } });
  return { expired, checked: candidates.length };
}
