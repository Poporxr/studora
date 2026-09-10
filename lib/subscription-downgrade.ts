import prisma from "@/lib/prisma";
import { SAGE_FREE_RETENTION_DAYS } from "@/lib/sage-retention";

/**
 * Downgrading to free shouldn't instantly expire a user's existing Sage
 * history. Their currently-unlimited sessions get the same short retention
 * window a new free session would receive.
 */
export async function applySageDowngradeGracePeriodForUser(userId: string) {
  const graceExpiry = new Date();
  graceExpiry.setDate(graceExpiry.getDate() + SAGE_FREE_RETENTION_DAYS);

  await prisma.sageChatSession.updateMany({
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
