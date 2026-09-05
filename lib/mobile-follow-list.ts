import prisma from "@/lib/prisma";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

const PAGE_SIZE = 30;

export type MobileFollowConnection = {
  id: string;
  name: string;
  username: string | null;
  imageUrl: string | null;
  university: string | null;
  universityShortName: string | null;
  department: string | null;
  level: string | null;
  isVerified: boolean;
  subscriptionBadge: boolean;
  isFollowedByMe: boolean;
};

export type MobileFollowConnectionsPage = {
  users: MobileFollowConnection[];
  nextCursor: string | null;
};

const connectionSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  imageUrl: true,
  studentProfile: {
    select: {
      university: { select: { name: true, shortName: true } },
      department: { select: { name: true } },
      level: { select: { name: true } },
    },
  },
} as const;

/**
 * Shared by the followers and following list endpoints — same shape, same
 * pagination, just querying opposite sides of the Follow relation
 * (`direction: "followers"` = who follows `targetUserId`, `"following"` =
 * who `targetUserId` follows).
 */
export async function getFollowConnectionsPage({
  targetUserId,
  direction,
  viewerId,
  cursor,
  limit = PAGE_SIZE,
}: {
  targetUserId: string;
  direction: "followers" | "following";
  viewerId: string;
  cursor?: string | null;
  limit?: number;
}): Promise<MobileFollowConnectionsPage> {
  const where = direction === "followers" ? { followingId: targetUserId } : { followerId: targetUserId };

  // Both sides are selected unconditionally (rather than branching the
  // select shape on `direction`) — a conditional select breaks Prisma's
  // payload type inference (it can't narrow `row.follower`/`row.following`
  // to `connectionSelect`'s shape when one branch is `undefined`), and the
  // extra join is cheap at this page size.
  const rows = await prisma.follow.findMany({
    where,
    select: {
      id: true,
      follower: { select: connectionSelect },
      following: { select: connectionSelect },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const people = page.map((row) => (direction === "followers" ? row.follower : row.following));

  const peopleIds = people.map((p) => p.id);
  const [profileImageUrls, myFollows, verifiedIds, subscriptionBadgeIds] = await Promise.all([
    getLatestProfileImageUrls(peopleIds),
    prisma.follow.findMany({
      where: { followerId: viewerId, followingId: { in: peopleIds } },
      select: { followingId: true },
    }),
    getApprovedVerificationUserIds(peopleIds),
    getProSubscriptionBadgeUserIds(peopleIds),
  ]);
  const iFollow = new Set(myFollows.map((f) => f.followingId));

  return {
    users: people.map((person) => ({
      id: person.id,
      name: [person.firstName, person.lastName].filter(Boolean).join(" ") || "Studora user",
      username: person.username,
      imageUrl: getResolvedProfileImageUrl({
        fallbackUrl: person.imageUrl,
        latestImageUrls: profileImageUrls,
        userId: person.id,
      }),
      university: person.studentProfile?.university?.name ?? null,
      universityShortName: person.studentProfile?.university?.shortName ?? null,
      department: person.studentProfile?.department?.name ?? null,
      level: person.studentProfile?.level?.name ?? null,
      isVerified: verifiedIds.has(person.id),
      subscriptionBadge: subscriptionBadgeIds.has(person.id),
      isFollowedByMe: person.id === viewerId ? false : iFollow.has(person.id),
    })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}
