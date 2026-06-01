import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export async function getApprovedVerificationUserIds(userIds: string[]) {
  const uniqueUserIds = Array.from(new Set(userIds.filter(Boolean)));

  if (uniqueUserIds.length === 0) {
    return new Set<string>();
  }

  const rows = await prisma.$queryRaw<Array<{ userId: string }>>(
    Prisma.sql`
      SELECT "userId"
      FROM "Verification"
      WHERE "deletedAt" IS NULL
        AND "status" = 'APPROVED'::"VerificationStatus"
        AND "userId" IN (${Prisma.join(uniqueUserIds)})
      GROUP BY "userId"
    `,
  );

  return new Set(rows.map((row) => row.userId));
}

export async function getApprovedVerificationIdsForUser(userId: string) {
  return prisma.$queryRaw<Array<{ id: string }>>(
    Prisma.sql`
      SELECT "id"
      FROM "Verification"
      WHERE "deletedAt" IS NULL
        AND "status" = 'APPROVED'::"VerificationStatus"
        AND "userId" = ${userId}::uuid
    `,
  );
}

export async function isUserApprovedVerified(userId: string) {
  const verifiedUserIds = await getApprovedVerificationUserIds([userId]);
  return verifiedUserIds.has(userId);
}

export async function countApprovedVerifiedUsers() {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>(
    Prisma.sql`
      SELECT COUNT(DISTINCT "userId") AS count
      FROM "Verification"
      WHERE "deletedAt" IS NULL
        AND "status" = 'APPROVED'::"VerificationStatus"
    `,
  );

  return Number(rows[0]?.count ?? 0);
}
