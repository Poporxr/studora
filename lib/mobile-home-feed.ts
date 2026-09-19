import {
  ResourceVisibility,
  type Prisma,
} from "@/app/generated/prisma/client";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import prisma from "@/lib/prisma";
import { publishedResourceWhere } from "@/lib/resource-eligibility";
import { rankForYouPage } from "@/lib/feed-ranking";
import { encodeFeedCursor, feedCursorWhere } from "@/lib/feed-cursor";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

export type MobileHomeFeedTab = "for-you" | "following" | "university";
export type MobileHomeFeedScope = "fresh" | "older";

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
      departmentId: true,
      levelId: true,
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
      uploadedDocument: {
        select: {
          previewPages: {
            orderBy: { pageNumber: "asc" as const },
            select: {
              blurhash: true,
              height: true,
              imageUrl: true,
              pageNumber: true,
              width: true,
            },
            take: 10,
          },
        },
      },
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

/**
 * Same rationale as getResourceReactionSummaries: Resource.commentCount is a
 * denormalized Postgres column only nudged by specific create/delete code
 * paths (comment actions route) — it drifts from Convex's actual comment
 * count (the real source of truth) whenever anything touches comments
 * without going through that exact path. The comment-thread page already
 * reads a live Convex count directly for this reason; this brings the feed
 * card and post header in line with it instead of showing a stale number.
 */
async function getCommentCountSummaries(resourceIds: string[]) {
  const convex = getConvexClient();
  const empty = new Map<string, number>();
  if (!convex || resourceIds.length === 0) {
    return empty;
  }
  try {
    const counts = await convex.query(api.comments.getVisibleCommentCountMany, { resourceIds });
    return new Map(Object.entries(counts));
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
 * selects isCorrect for that reason). Also resolves correctOptionId so the
 * client can highlight the right choice once the viewer has answered —
 * fetched only for quizzes they've actually answered, never for the ones
 * they haven't.
 */
async function getViewerQuizAnswers(resourceIds: string[], userId: string) {
  const empty = new Map<string, { optionId: string; isCorrect: boolean; correctOptionId: string | null }>();
  if (resourceIds.length === 0) return empty;

  const answers = await prisma.quizPostAnswer.findMany({
    where: { resourceId: { in: resourceIds }, userId },
    select: { resourceId: true, optionId: true, isCorrect: true },
  });
  if (answers.length === 0) return empty;

  const answeredResourceIds = answers.map((answer) => answer.resourceId);
  const correctOptions = await prisma.quizPostOption.findMany({
    where: { resourceId: { in: answeredResourceIds }, isCorrect: true },
    select: { resourceId: true, id: true },
  });
  const correctOptionByResource = new Map(correctOptions.map((option) => [option.resourceId, option.id]));

  return new Map(
    answers.map((answer) => [
      answer.resourceId,
      { optionId: answer.optionId, isCorrect: answer.isCorrect, correctOptionId: correctOptionByResource.get(answer.resourceId) ?? null },
    ])
  );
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

export function getBaseWhere(now = new Date()): Prisma.ResourceWhereInput {
  return publishedResourceWhere(now);
}

const MAX_CONSECUTIVE_SAME_KIND = 3;

/**
 * Greedily reorders a fetched page so no more than MAX_CONSECUTIVE_SAME_KIND
 * items of the same PostKind land back to back — otherwise a run of document
 * uploads (by far the most common kind) can bury a poll/discussion/quiz post
 * several screens down, or a page could be nothing but documents. This only
 * reorders WITHIN one fetched page (not across the whole feed), which is a
 * deliberate tradeoff: it keeps the existing (createdAt desc, id desc) cursor
 * fully valid — pagination correctness comes from that raw fetch order,
 * never from this display reorder, so getMobileHomeFeedPage computes
 * nextCursor from the page BEFORE calling this.
 */
function declusterByKind<T extends { kind: string }>(items: T[]): T[] {
  const pool = [...items];
  const result: T[] = [];

  while (pool.length > 0) {
    let pickIndex = 0;

    if (result.length >= MAX_CONSECUTIVE_SAME_KIND) {
      const recentKind = result[result.length - 1].kind;
      const isOnARun = result.slice(-MAX_CONSECUTIVE_SAME_KIND).every((item) => item.kind === recentKind);
      if (isOnARun) {
        const differentKindIndex = pool.findIndex((item) => item.kind !== recentKind);
        if (differentKindIndex !== -1) pickIndex = differentKindIndex;
      }
    }

    result.push(pool[pickIndex]);
    pool.splice(pickIndex, 1);
  }

  return result;
}

/**
 * Shared resource -> mobile feed item shape used by the home feed and the
 * PostBookmark-backed "Bookmarks" vault (GET /api/mobile/me/bookmarks) so a
 * bookmarked post hydrates identically wherever it's read from — same
 * author/verification resolution, same viewerLiked/viewerBookmarked/stats.
 */
export async function hydrateMobileResources(resources: MobileHomeResource[], userId: string) {
  const authorIds = resources.map((resource) => resource.author?.id).filter(Boolean) as string[];
  const resourceIds = resources.map((item) => item.id);

  const [verifiedUserIds, profileImageUrls, subscriptionBadgeUserIds, reactionSummaries, commentCounts, bookmarkedResourceIds, viewerPollVotes, viewerQuizAnswers] = await Promise.all([
    getApprovedVerificationUserIds(authorIds),
    getLatestProfileImageUrls(authorIds),
    getProSubscriptionBadgeUserIds(authorIds),
    getResourceReactionSummaries(resourceIds, userId),
    getCommentCountSummaries(resourceIds),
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
        subscriptionBadge: subscriptionBadgeUserIds.has(resource.author.id),
      } : null,
      viewerLiked: reactionSummary?.viewerLiked ?? false,
      viewerBookmarked: bookmarkedResourceIds.has(resource.id),
      viewerPollVoteOptionId: viewerPollVotes.get(resource.id) ?? null,
      viewerQuizAnswer: viewerQuizAnswers.get(resource.id) ?? null,
      stats: {
        likes: reactionSummary?.count ?? resource.reactionCount,
        comments: commentCounts.get(resource.id) ?? resource.commentCount,
        bookmarks: resource.bookmarkCount + resource._count.bookmarks,
        views: resource.viewCount,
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
  scope = "fresh",
  seenWindowMs,
  excludeOpenedResources = true,
}: {
  userId: string;
  studentUniversityId?: string | null;
  cursor?: string | null;
  limit?: number;
  tab: MobileHomeFeedTab | "user-posts";
  authorId?: string;
  scope?: MobileHomeFeedScope;
  seenWindowMs?: number;
  excludeOpenedResources?: boolean;
}) {
  const pageSize = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);
  const baseWhere = getBaseWhere();

  const where: Prisma.ResourceWhereInput = {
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
    const { getStudentFeedSeenResourceIds } = await import("@/lib/student-home-feed");
    const seenIds = scope === "fresh" ? await getStudentFeedSeenResourceIds(userId, seenWindowMs) : [];
    where.notInterestedUsers = { none: { userId } };
    if (seenIds.length > 0) where.id = { notIn: seenIds };
    if (scope === "fresh" && excludeOpenedResources) where.views = { none: { userId } };
  }

  if (tab === "university" && !studentUniversityId) return { items: [], nextCursor: null, scope };
  if (tab === "university" && studentUniversityId) {
    where.universityId = studentUniversityId;
  } else if (tab === "following") {
    where.author = { followers: { some: { followerId: userId } } };
  } else if (tab === "user-posts" && authorId) {
    where.authorId = authorId;
  }

  const resources = await prisma.resource.findMany({
    where: { AND: [where, await feedCursorWhere(cursor)] },
    include: mobileResourceInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: pageSize + 1,
  });

  const pageResources = resources.slice(0, pageSize);
  // Cursor is derived from the raw (createdAt desc, id desc) order — BEFORE
  // declustering reorders the page for display — so pagination stays exact
  // regardless of how these same pageSize items get shuffled below.
  const nextCursor = resources.length > pageSize ? encodeFeedCursor(pageResources[pageResources.length - 1]) : null;

  // Following, University, and profile history remain chronological.
  let displayResources = pageResources;
  if (tab === "for-you") {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId },
      select: { departmentId: true, levelId: true, courseEnrollments: { where: { status: "ACTIVE" }, select: { courseId: true } } },
    });
    displayResources = declusterByKind(rankForYouPage(pageResources, {
      departmentId: profile?.departmentId, levelId: profile?.levelId,
      courseIds: profile?.courseEnrollments.map((enrollment) => enrollment.courseId) ?? [],
    }));
  }
  const items = await hydrateMobileResources(displayResources, userId);

  return { items, nextCursor, scope };
}
