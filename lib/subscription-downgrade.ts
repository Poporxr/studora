import prisma from "@/lib/prisma";
import { SAGE_FREE_RETENTION_DAYS } from "@/lib/sage-retention";
import type { Prisma } from "@/app/generated/prisma/client";
import { entitledSubscriptionWhere } from "@/lib/subscription-policy";

/**
 * Downgrading to free shouldn't instantly expire a user's existing Sage
 * history. Their currently-unlimited sessions get the same short retention
 * window a new free session would receive.
 */
export async function applySageDowngradeGracePeriodForUser(userId: string, tx: Prisma.TransactionClient = prisma, now = new Date()) {
  if (await tx.subscription.findFirst({ where: { userId, ...entitledSubscriptionWhere(now) }, select: { id: true } })) return;
  const graceExpiry = new Date(now);
  graceExpiry.setDate(graceExpiry.getDate() + SAGE_FREE_RETENTION_DAYS);

  await tx.sageChatSession.updateMany({
    where: { expiresAt: null, toolSession: { userId, deletedAt: null } },
    data: { expiresAt: graceExpiry },
  });
}

export async function applySageDowngradeGracePeriodForPaystackSubscription(
  subscriptionCode: string,
) {
  const subscription = await prisma.subscription.findFirst({
    where: { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode },
    select: { userId: true },
  });
  if (!subscription) return;

  await applySageDowngradeGracePeriodForUser(subscription.userId);
}
