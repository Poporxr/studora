import prisma from "@/lib/prisma";
import { entitledSubscriptionWhere, SUBSCRIPTION_GRACE_DAYS } from "@/lib/subscription-policy";
import { applySageDowngradeGracePeriodForUser } from "@/lib/subscription-downgrade";

export async function reconcileSubscriptionExpiry(now = new Date()) {
  const cutoff = new Date(now.getTime() - SUBSCRIPTION_GRACE_DAYS * 86_400_000);
  const candidates = await prisma.subscription.findMany({ where: {
    status: { in: ["ACTIVE", "TRIALING", "PAST_DUE", "CANCELED"] },
    NOT: entitledSubscriptionWhere(now),
  }, orderBy: { updatedAt: "asc" }, take: 100, select: { id: true, userId: true } });
  let expired = 0;
  for (const candidate of candidates) {
    expired += await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${candidate.userId}))`;
      const result = await tx.subscription.updateMany({ where: { id: candidate.id, status: { not: "EXPIRED" }, NOT: entitledSubscriptionWhere(now) }, data: { status: "EXPIRED" } });
      if (result.count) await applySageDowngradeGracePeriodForUser(candidate.userId, tx, now);
      return result.count;
    });
  }
  await prisma.subscription.updateMany({ where: { provider: "PAYSTACK", status: { in: ["ACTIVE", "TRIALING"] }, canceledAt: null, currentPeriodEnd: { lte: now, gt: cutoff } }, data: { status: "PAST_DUE" } });
  return { expired, checked: candidates.length };
}
