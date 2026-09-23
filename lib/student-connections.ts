import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "./profile-images";
import { getProSubscriptionBadgeUserIds } from "./mobile-subscription-badge";
import { getApprovedVerificationUserIds } from "./user-verifications";

const personSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  imageUrl: true,
  studentProfile: { select: { department: { select: { name: true } } } },
} as const;

export async function getStudentConnections(
  userId: string,
  viewerId: string,
  tab: "followers" | "following",
  page: number,
) {
  const offset = (page - 1) * 30;
  const people =
    tab === "following"
      ? (
          await prisma.follow.findMany({
            where: {
              followerId: userId,
              following: { deletedAt: null, status: "ACTIVE" },
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: offset,
            take: 31,
            select: { following: { select: personSelect } },
          })
        ).map((row) => row.following)
      : (
          await prisma.follow.findMany({
            where: {
              followingId: userId,
              follower: { deletedAt: null, status: "ACTIVE" },
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            skip: offset,
            take: 31,
            select: { follower: { select: personSelect } },
          })
        ).map((row) => row.follower);
  const visible = people.slice(0, 30);
  const ids = visible.map((person) => person.id);
  const [images, proIds, verifiedIds, following] = await Promise.all([
    getLatestProfileImageUrls(ids),
    getProSubscriptionBadgeUserIds(ids),
    getApprovedVerificationUserIds(ids),
    ids.length
      ? prisma.follow.findMany({
          where: { followerId: viewerId, followingId: { in: ids } },
          select: { followingId: true },
        })
      : Promise.resolve([]),
  ]);
  const followingIds = new Set(following.map((row) => row.followingId));
  return {
    hasMore: people.length > 30,
    people: visible.map((person) => {
      const name =
        [person.firstName, person.lastName].filter(Boolean).join(" ") ||
        person.username ||
        "Student";
      return {
        id: person.id,
        name,
        handle: person.username ? `@${person.username}` : null,
        initials: name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase(),
        imageUrl: getResolvedProfileImageUrl({
          userId: person.id,
          fallbackUrl: person.imageUrl,
          latestImageUrls: images,
        }),
        department: person.studentProfile?.department?.name,
        subscriptionBadge: proIds.has(person.id),
        verified: verifiedIds.has(person.id),
        following: followingIds.has(person.id),
      };
    }),
  };
}
