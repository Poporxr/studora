import {
  PostKind,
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

export const mobileResourceInclude = {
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
  pollOptions: {
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, text: true, voteCount: true },
  },
  // isCorrect is deliberately never selected here — this include backs the
  // general feed/bookmarks read paths, and leaking the answer key for
  // options the viewer hasn't answered yet would spoil the quiz. The
  // viewer's own already-submitted answer (with isCorrect) is merged in
  // separately by hydrateMobileResources, from a query scoped to their userId.
  quizOptions: {
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, text: true, answerCount: true },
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

/**
 * Reads like counts live from Convex (resourceReactions is the actual
 * source of truth) instead of trusting Resource.reactionCount — that
 * column is a denormalized cache that's only ever updated as a side
 * effect of the toggle-like mutation, so any reaction written another way
 * (seeding, an admin action, a missed sync) leaves it stale. This was
 * producing exactly that: viewerLiked correctly read live from Convex
 * while the count came from the stale cache, showing an active like with
 * a count of 0. Reading both from the same query eliminates the drift.
 */
async function getResourceReactionSummaries(resourceIds: string[], userId: string) {
  const convex = getConvexClient();
  const empty = new Map<string, { count: number; viewerLiked: boolean }>();
  if (!convex || resourceIds.length === 0) {
    return empty;
  }
  try {
    const summaries = await convex.query(
      api.resourceReactions.getSummaryMany,
      { resourceIds, userId }
    );
    return new Map(Object.entries(summaries));
  } catch {
    return empty;
  }
}

/** The viewer's own vote per poll, if any — used to render "you voted for X" instead of the picker. */
async function getViewerPollVotes(resourceIds: string[], userId: string) {
  const empty = new Map<string, string>();
  if (resourceIds.length === 0) return empty;
  const votes = await prisma.pollVote.findMany({
    where: { resourceId: { in: resourceIds }, userId },
    select: { resourceId: true, optionId: true },
  });
  return new Map(votes.map((vote) => [vote.resourceId, vote.optionId]));
}

/**
 * The viewer's own quiz answer, if any — includes isCorrect since it's
 * revealing the viewer's own already-submitted result, not the answer key
 * for options they haven't picked (mobileResourceInclude.quizOptions never
 * selects isCorrect for that reason).
 */
async function getViewerQuizAnswers(resourceIds: string[], userId: string) {
  const empty = new Map<string, { optionId: string; isCorrect: boolean }>();
  if (resourceIds.length === 0) return empty;
  const answers = await prisma.quizPostAnswer.findMany({
    where: { resourceId: { in: resourceIds }, userId },
    select: { resourceId: true, optionId: true, isCorrect: true },
  });
  return new Map(answers.map((answer) => [answer.resourceId, { optionId: answer.optionId, isCorrect: answer.isCorrect }]));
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

/**
 * TEXT/POLL/QUIZ posts are excluded from the general discovery feed for now
 * — the mobile FeedCard has no rendering support for them yet (no vote UI,
 * no quiz-option display), so surfacing them here would show a garbled,
 * effectively-empty card. Drop this filter once FeedCard grows that support;
 * POST /api/mobile/feed/posts and the vote/answer action routes already
 * work end-to-end independent of this restriction.
 */
function getBaseWhere(now = new Date()): Prisma.ResourceWhereInput {
  return {
    deletedAt: null,
    status: ResourceStatus.APPROVED,
    kind: PostKind.RESOURCE,
    OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
  };
}

/**
 * Shared resource -> mobile feed item shape used by the home feed and the
 * PostBookmark-backed "Bookmarks" vault (GET /api/mobile/me/bookmarks) so a
 * bookmarked post hydrates identically wherever it's read from — same
 * author/verification resolution, same viewerLiked/viewerBookmarked/stats.
 */
export async function hydrateMobileResources(resources: MobileHomeResource[], userId: string) {
  const authorIds = resources.map((resource) => resource.author?.id).filter(Boolean) as string[];

  const [verifiedUserIds, profileImageUrls] = await Promise.all([
    getApprovedVerificationUserIds(authorIds),
    getLatestProfileImageUrls(authorIds),
  ]);

  const resourceIds = resources.map((item) => item.id);
  const [reactionSummaries, bookmarkedResourceIds, viewerPollVotes, viewerQuizAnswers] = await Promise.all([
    getResourceReactionSummaries(resourceIds, userId),
    getViewerBookmarkedPostIds(resourceIds, userId),
    getViewerPollVotes(resourceIds, userId),
    getViewerQuizAnswers(resourceIds, userId),
  ]);

  return resources.map((resource) => {
    const authorImageUrl = getResolvedProfileImageUrl({
      fallbackUrl: resource.author?.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: resource.author?.id,
    });
    const reactionSummary = reactionSummaries.get(resource.id);

    return {
      ...resource,
      author: resource.author ? {
        ...resource.author,
        imageUrl: authorImageUrl,
        isVerified: verifiedUserIds.has(resource.author.id),
      } : null,
      viewerLiked: reactionSummary?.viewerLiked ?? false,
      viewerBookmarked: bookmarkedResourceIds.has(resource.id),
      viewerPollVoteOptionId: viewerPollVotes.get(resource.id) ?? null,
      viewerQuizAnswer: viewerQuizAnswers.get(resource.id) ?? null,
      stats: {
        likes: reactionSummary?.count ?? resource.reactionCount,
        comments: resource.commentCount,
        bookmarks: resource.bookmarkCount + resource._count.bookmarks,
        views: resource.viewCount + resource._count.views,
        reposts: resource.repostCount
      }
    };
  });
}

/** Resources the viewer has bookmarked via the social feed's bookmark button (PostBookmark) — NOT ResourceBookmark, which backs course-page "Saved" resources. */
export async function getMobileBookmarkedResources(userId: string) {
  const bookmarks = await prisma.postBookmark.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      resource: { include: mobileResourceInclude },
    },
  });

  const hydrated = await hydrateMobileResources(bookmarks.map((b) => b.resource), userId);
  const hydratedById = new Map(hydrated.map((resource) => [resource.id, resource]));

  return bookmarks.map((bookmark) => ({
    id: bookmark.id,
    createdAt: bookmark.createdAt,
    resource: hydratedById.get(bookmark.resource.id)!,
  }));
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
  const baseWhere = getBaseWhere();

  let where: Prisma.ResourceWhereInput = {
    ...baseWhere,
    visibility: {
      in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY],
    },
  };

  // "Not interested" / "already seen" exclusion is a discovery-feed
  // pagination concern — it must never apply to a user's own post history.
  // Without this guard, a user who scrolled past their own post in their
  // feed (marking it "seen") would silently stop seeing it on their own
  // profile forever.
  if (tab !== "user-posts") {
    const notInterestedList = await prisma.resourceNotInterested.findMany({
      where: { userId },
      select: { resourceId: true }
    });

    const { getStudentFeedSeenResourceIds } = await import("@/lib/student-home-feed");
    const seenIds = await getStudentFeedSeenResourceIds(userId);

    const notInterestedIds = notInterestedList.map(n => n.resourceId);
    const excludedIds = [...notInterestedIds, ...seenIds];

    where.id = { notIn: excludedIds };
    where.views = { none: { userId } };
  }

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
  const items = await hydrateMobileResources(pageResources, userId);

  return {
    items,
    nextCursor: resources.length > pageSize ? pageResources.at(-1)?.id ?? null : null,
  };
}
