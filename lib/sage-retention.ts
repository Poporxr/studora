import prisma from "@/lib/prisma";
import { getEntitledSubscription } from "@/lib/subscription";

export const SAGE_FREE_RETENTION_DAYS = 3;
export const SAGE_FREE_MAX_SESSIONS = 30;

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Soft-deletes this user's already-expired Sage sessions. Soft-delete
 * (ToolSession.deletedAt), not a real DELETE — ToolSession rows can have a
 * SavedItem attached, and every session is created with isSaved:true
 * regardless of whether the user actually bookmarked it, so a hard delete
 * risks silently destroying something a user believes they saved. Every
 * existing read path already filters deletedAt: null, so soft-deleted
 * sessions disappear from listings for free. Shared by the "load chats"
 * read path and enforceSageRetentionAndGetExpiry below.
 */
export async function deleteExpiredSageSessionsForUser(userId: string, now: Date = new Date()): Promise<void> {
  const expiredSessions = await prisma.toolSession.findMany({
    where: { userId, deletedAt: null, sageChat: { expiresAt: { lt: now } } },
    select: { id: true },
  });
  if (expiredSessions.length === 0) return;

  await prisma.toolSession.updateMany({
    where: { id: { in: expiredSessions.map((session) => session.id) } },
    data: { deletedAt: now },
  });
}

/**
 * Enforces free-tier Sage retention right before a new session is created:
 * 1. Soft-deletes this user's already-expired sessions.
 * 2. If they're still at/over the cap, soft-deletes the oldest ones until
 *    there's room for the one about to be created.
 * No-op for paid users — they have no cap and no expiry.
 *
 * Returns the `expiresAt` to stamp on the new SageChatSession (null means
 * "never expires").
 */
export async function enforceSageRetentionAndGetExpiry(userId: string): Promise<Date | null> {
  const subscription = await getEntitledSubscription(userId);
  if (subscription) return subscription.plan.sageChatRetentionDays === null ? null : addDays(new Date(), subscription.plan.sageChatRetentionDays);

  const now = new Date();
  await deleteExpiredSageSessionsForUser(userId, now);

  const remainingCount = await prisma.toolSession.count({
    where: { userId, deletedAt: null, sageChat: { isNot: null } },
  });

  // Leave room for the one about to be created.
  if (remainingCount >= SAGE_FREE_MAX_SESSIONS) {
    const overBy = remainingCount - SAGE_FREE_MAX_SESSIONS + 1;
    const oldest = await prisma.toolSession.findMany({
      where: { userId, deletedAt: null, sageChat: { isNot: null } },
      orderBy: { createdAt: "asc" },
      take: overBy,
      select: { id: true },
    });
    if (oldest.length > 0) {
      await prisma.toolSession.updateMany({
        where: { id: { in: oldest.map((session) => session.id) } },
        data: { deletedAt: now },
      });
    }
  }

  return addDays(now, SAGE_FREE_RETENTION_DAYS);
}

/** Prisma where-clause fragment for "not expired" — spread into any query listing a user's Sage sessions. */
export function notExpiredSageChatFilter(now: Date = new Date()) {
  return { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
}
