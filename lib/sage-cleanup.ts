import prisma from "@/lib/prisma";

const DEFAULT_BATCH_SIZE = 500;

/**
 * Daily sweep: soft-deletes expired Sage sessions for ANY user, including
 * ones who never open the app again. The per-request sweep in
 * lib/sage-retention.ts only fires when a user actively creates or lists
 * sessions — this is what catches everyone else, so an abandoned free
 * account doesn't sit on 30 expired-but-undeleted conversations forever.
 * Batched (not one giant UPDATE) since this runs against the whole table.
 */
export async function cleanupExpiredSageSessions({ batchSize = DEFAULT_BATCH_SIZE }: { batchSize?: number } = {}) {
  const now = new Date();
  let deletedCount = 0;

  while (true) {
    const expired = await prisma.toolSession.findMany({
      where: { deletedAt: null, sageChat: { expiresAt: { lt: now } } },
      select: { id: true },
      take: batchSize,
    });

    if (expired.length === 0) break;

    await prisma.toolSession.updateMany({
      where: { id: { in: expired.map((session) => session.id) } },
      data: { deletedAt: now },
    });

    deletedCount += expired.length;
    if (expired.length < batchSize) break;
  }

  return { deletedCount };
}
