import {
  ResourceStatus,
  ResourceVisibility,
  type Prisma,
} from "@/app/generated/prisma/client";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

export type MobileHomeFeedTab = "for-you" | "following" | "university";

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 20;

const mobileResourceInclude = {
  author: {
    select: {
      email: true,
      firstName: true,
      id: true,
      imageUrl: true,
      lastName: true,
      username: true,
    },
  },
  university: {
    select: {
      name: true,
      shortName: true,
    },
  },
  course: {
    select: {
      code: true,
      title: true,
      department: {
        select: {
          code: true,
          name: true,
        },
      },
      level: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  },
  pastQuestion: {
    select: {
      department: true,
      institutionName: true,
    },
  },
  files: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true,
      fileName: true,
      fileKey: true,
      url: true,
      label: true,
      pageCount: true,
      sizeBytes: true,
      mimeType: true,
    },
  },
  _count: {
    select: {
      bookmarks: true,
      downloads: true,
      views: true,
    },
  },
} satisfies Prisma.ResourceInclude;

type MobileHomeResource = Prisma.ResourceGetPayload<{ include: typeof mobileResourceInclude }>;

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

async function getViewerLikedResourceIds(resourceIds: string[], userId: string) {
  const convex = getConvexClient();
  if (!convex || resourceIds.length === 0) {
    return new Set<string>();
  }
  try {
    const likedResourceIds = await convex.query(
      api.resourceReactions.getViewerLikedMany,
      { resourceIds, userId }
    );
    return new Set(likedResourceIds);
  } catch {
    return new Set<string>();
  }
}

async function getViewerBookmarkedPostIds(resourceIds: string[], userId: string) {
  if (resourceIds.length === 0) return new Set<string>();
  const postBookmarkDelegate = (
    prisma as typeof prisma & { postBookmark?: typeof prisma.postBookmark }
  ).postBookmark;

  if (!postBookmarkDelegate) return new Set<string>();

  const bookmarks = await postBookmarkDelegate.findMany({
    where: { resourceId: { in: resourceIds }, userId },
    select: { resourceId: true },
  });
  return new Set(bookmarks.map((bookmark) => bookmark.resourceId));
}

function getBaseWhere(now = new Date()): Prisma.ResourceWhereInput {
  return {
    deletedAt: null,
    status: ResourceStatus.APPROVED,
    OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
  };
}

export async function getMobileHomeFeedPage({
  userId,
  studentUniversityId,
  cursor,
  limit = DEFAULT_PAGE_SIZE,
  tab,
  authorId,
}: {
  userId: string;
  studentUniversityId?: string | null;
  cursor?: string | null;
  limit?: number;
  tab: MobileHomeFeedTab | "user-posts";
  authorId?: string;
}) {
  const pageSize = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);

  // Exclude posts marked as Not Interested
  const notInterestedList = await prisma.resourceNotInterested.findMany({
    where: { userId },
    select: { resourceId: true }
  });
  
  // Also exclude posts they have already scrolled past (tracked in Redis)
  const { getStudentFeedSeenResourceIds } = await import("@/lib/student-home-feed");
  const seenIds = await getStudentFeedSeenResourceIds(userId);
  
  const notInterestedIds = notInterestedList.map(n => n.resourceId);
  const excludedIds = [...notInterestedIds, ...seenIds];

  const baseWhere = getBaseWhere();
  
  let where: Prisma.ResourceWhereInput = {
    ...baseWhere,
    visibility: {
      in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY],
    },
    id: { notIn: excludedIds },
    views: { none: { userId } }
  };

  if (tab === "university" && studentUniversityId) {
    where.universityId = studentUniversityId;
  } else if (tab === "following") {
    const following = await prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true }
    });
    const followingIds = following.map(f => f.followingId);
    where.authorId = { in: followingIds };
  } else if (tab === "user-posts" && authorId) {
    where.authorId = authorId;
  }

  const resources = await prisma.resource.findMany({
    where,
    include: mobileResourceInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: pageSize + 1,
  });

  const pageResources = resources.slice(0, pageSize);
  const authorIds = pageResources
    .map((resource) => resource.author?.id)
    .filter(Boolean) as string[];
    
  const [verifiedUserIds, profileImageUrls] = await Promise.all([
    getApprovedVerificationUserIds(authorIds),
    getLatestProfileImageUrls(authorIds),
  ]);

  const pageResourceIds = pageResources.map((item) => item.id);
  const [likedResourceIds, bookmarkedResourceIds] = await Promise.all([
    getViewerLikedResourceIds(pageResourceIds, userId),
    getViewerBookmarkedPostIds(pageResourceIds, userId),
  ]);

  const items = pageResources.map((resource) => {
    const authorImageUrl = getResolvedProfileImageUrl({
      fallbackUrl: resource.author?.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: resource.author?.id,
    });

    return {
      ...resource,
      author: resource.author ? {
        ...resource.author,
        imageUrl: authorImageUrl,
        isVerified: verifiedUserIds.has(resource.author.id),
      } : null,
      viewerLiked: likedResourceIds.has(resource.id),
      viewerBookmarked: bookmarkedResourceIds.has(resource.id),
      // Aggregate stats
      stats: {
        likes: resource.reactionCount,
        comments: resource.commentCount,
        bookmarks: resource.bookmarkCount + resource._count.bookmarks,
        views: resource.viewCount + resource._count.views,
        reposts: resource.repostCount
      }
    };
  });

  return {
    items,
    nextCursor: resources.length > pageSize ? pageResources.at(-1)?.id ?? null : null,
  };
}
