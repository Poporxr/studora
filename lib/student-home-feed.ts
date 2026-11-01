import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import {
  PostKind,
  ResourceType,
  ResourceVisibility,
  type Prisma,
} from "@/app/generated/prisma/client";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { cachedJson, redis } from "@/lib/redis";
import { publishedResourceWhere, resourceVisibilityWhere } from "@/lib/resource-eligibility";
import { getStudentCourseIds } from "@/lib/student-resource-access";
import { RECORD_FEED_IMPRESSIONS } from "@/lib/feed-impressions";
import { encodeFeedCursor, feedCursorWhere } from "@/lib/feed-cursor";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";
import { getBaseWhere as getMobileFeedBaseWhere, getMobileHomeFeedPage } from "@/lib/mobile-home-feed";
import type {
  StudentDashboardContributor,
  StudentDashboardFeedItem,
  StudentDashboardRightRailData,
} from "@/app/(student)/student/home/student-dashboard-feed-client";

export type StudentHomeFeedTab = "for-you" | "my-university" | "across-universities";

export type StudentHomeFeedPage = {
  items: StudentDashboardFeedItem[];
  nextCursor: string | null;
  showingOlder?: boolean;
};

type StudentUser = Awaited<ReturnType<typeof requireStudentUser>>;

export type StudentHomeTimingEvent = {
  detail?: string;
  durationMs: number;
  phase: "auth" | "context" | "redis" | "prisma" | "response";
};

export type StudentHomeTiming = {
  record: (event: StudentHomeTimingEvent) => void;
};

export function createStudentHomeTiming() {
  const events: StudentHomeTimingEvent[] = [];

  return {
    events,
    record(event: StudentHomeTimingEvent) {
      events.push({
        ...event,
        durationMs: Math.round(event.durationMs * 10) / 10,
      });
    },
  };
}

export function logStudentHomeTiming(
  label: string,
  timing: { events: StudentHomeTimingEvent[] },
) {
  if (process.env.STUDENT_HOME_DEBUG_TIMING !== "1" || timing.events.length === 0) return;

  const summary = timing.events
    .map((event) => {
      const detail = event.detail ? `:${event.detail}` : "";
      return `${event.phase}${detail}=${event.durationMs}ms`;
    })
    .join(" ");

  console.info(`[student-home] ${label} ${summary}`);
}

export async function getStudentHomePageData() {
  const timing = createStudentHomeTiming();
  const responseStart = performance.now();
  const authStart = performance.now();
  const user = await requireStudentUser();
  timing.record({
    detail: "requireStudentUser",
    durationMs: performance.now() - authStart,
    phase: "auth",
  });
  const context = await getStudentHomeContext({ timing, user });
  const initialFeed = await getStudentHomeFeedPage({
    context,
    tab: "for-you",
    timing,
  });
  timing.record({
    detail: "page",
    durationMs: performance.now() - responseStart,
    phase: "response",
  });
  logStudentHomeTiming("page", timing);

  return { initialFeed, user };
}

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 20;
const FEED_SEEN_TTL_SECONDS = 60 * 60 * 24 * 30;
const FEED_SEEN_MAX_IDS = 2000;
const MAX_IMPRESSION_RESOURCE_IDS = 20;

const feedTones: StudentDashboardFeedItem["departmentTone"][] = [
  "violet",
  "emerald",
  "amber",
  "rose",
  "blue",
];

const contributorTones: StudentDashboardContributor["tone"][] = [
  "rose",
  "violet",
  "blue",
  "emerald",
  "amber",
];

function formatResourceType(type: ResourceType) {
  return type
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    notation: value >= 1000 ? "compact" : "standard",
  }).format(value);
}

function formatFileSize(sizeBytes: number | null | undefined) {
  if (!sizeBytes || sizeBytes <= 0) return "File";

  const units = ["B", "KB", "MB", "GB"];
  let size = sizeBytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: size >= 10 || unitIndex === 0 ? 0 : 1,
  }).format(size)} ${units[unitIndex]}`;
}

function formatPages(pageCount: number | null | undefined) {
  if (!pageCount || pageCount <= 0) return "PDF";
  return `${pageCount} page${pageCount === 1 ? "" : "s"}`;
}

function formatRelativeTime(date: Date | null | undefined) {
  if (!date) return "Recently";

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });
}

function getInitials(value: string) {
  const parts = value
    .replace(/department/gi, "")
    .split(/[\s_-]+/)
    .filter(Boolean);

  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();

  return parts
    .slice(0, 3)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getAuthorProfileHref({
  authorId,
  departmentCode,
  fallback,
}: {
  authorId: string | null;
  departmentCode?: string | null;
  fallback: string;
}) {
  if (authorId) return `/student/user-profile/${authorId}`;

  if (departmentCode) {
    return `/student/user-profile/dept-${encodeURIComponent(departmentCode.toLowerCase())}`;
  }

  return `/student/user-profile/${encodeURIComponent(
    fallback.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  )}`;
}

function getAuthorName(author: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
} | null) {
  return (
    [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
    author?.username ||
    author?.email ||
    "Studora Library"
  );
}

function getAuthorHandle(author: {
  email: string;
  username: string | null;
} | null) {
  if (author?.username) return `@${author.username}`;

  const emailHandle = author?.email.split("@")[0];
  return emailHandle ? `@${emailHandle}` : "@studora";
}

function getResourceEngagement(resource: {
  bookmarkCount: number;
  commentCount: number;
  downloadCount: number;
  reactionCount: number;
  repostCount: number;
  viewCount: number;
}) {
  return (
    resource.commentCount +
    resource.reactionCount +
    resource.repostCount +
    resource.bookmarkCount +
    resource.downloadCount +
    resource.viewCount
  );
}

function getPreviewBody(description: string | null, tags: string[]) {
  if (description?.trim()) return description;
  if (tags.length > 0) {
    return `Includes ${tags.slice(0, 4).join(", ")} for quick revision.`;
  }

  return "Open this resource to preview its files, save it, or download it for study.";
}

function getStringField(value: unknown, keys: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const record = value as Record<string, unknown>;

  for (const key of keys) {
    const field = record[key];
    if (typeof field === "string" && field.trim()) return field.trim();
  }

  return null;
}

function getObjectField(value: unknown, key: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const field = (value as Record<string, unknown>)[key];
  return field && typeof field === "object" && !Array.isArray(field) ? field : null;
}

const universityMetadataKeys = [
  "university",
  "institution",
  "school",
  "universityName",
  "institutionName",
  "institutionShortName",
];

function getUniversityAbbreviation(value: string | null | undefined) {
  if (!value) return undefined;

  const normalized = value.trim();
  const known: Record<string, string> = {
    "university of lagos": "UNILAG",
    "obafemi awolowo university": "OAU",
    "university of ibadan": "UI",
    "university of nigeria": "UNN",
    "university of benin": "UNIBEN",
    "ahmadu bello university": "ABU",
    "covenant university": "CU",
    "babcock university": "BU",
  };
  const knownValue = known[normalized.toLowerCase()];

  if (knownValue) return knownValue;
  if (normalized.length <= 12) return normalized.toUpperCase();

  const acronym = normalized
    .replace(/\b(university|college|polytechnic|federal|state|of|the|and)\b/gi, "")
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return acronym.length >= 2 ? acronym.slice(0, 8) : undefined;
}

function getRegisteredUniversityName(user: StudentUser) {
  const publicMetadata = getObjectField(user.metadata, "public");
  const unsafeMetadata = getObjectField(user.metadata, "unsafe");
  const publicAcademicProfile = getObjectField(publicMetadata, "academicProfile");
  const unsafeAcademicProfile = getObjectField(unsafeMetadata, "academicProfile");

  return (
    getStringField(user.studentProfile?.privateMetadata, universityMetadataKeys) ??
    getStringField(publicAcademicProfile, universityMetadataKeys) ??
    getStringField(unsafeAcademicProfile, universityMetadataKeys) ??
    getStringField(publicMetadata, universityMetadataKeys) ??
    getStringField(unsafeMetadata, universityMetadataKeys) ??
    getStringField(user.metadata, universityMetadataKeys)
  );
}

export async function getStudentHomeContext({
  timing,
  user,
}: {
  timing?: StudentHomeTiming;
  user?: StudentUser;
} = {}) {
  const authStart = performance.now();
  const resolvedUser = user ?? (await requireStudentUser());
  if (!user) {
    timing?.record({
      detail: "requireStudentUser",
      durationMs: performance.now() - authStart,
      phase: "auth",
    });
  }

  const contextStart = performance.now();
  const departmentId = resolvedUser.studentProfile?.departmentId;
  const studentUniversityId = resolvedUser.studentProfile?.universityId;

  const [department, studentUniversity, courseIds] = await Promise.all([
    departmentId
      ? prisma.department.findUnique({
          where: { id: departmentId },
          select: { code: true, name: true },
        })
      : Promise.resolve(null),
    studentUniversityId
      ? prisma.institution.findUnique({
          where: { id: studentUniversityId },
          select: { name: true, shortName: true },
        })
      : Promise.resolve(null),
    getStudentCourseIds(resolvedUser),
  ]);

  const context = {
    courseIds,
    department,
    departmentId,
    registeredUniversityName: getRegisteredUniversityName(resolvedUser),
    studentUniversity,
    studentUniversityId,
    userId: resolvedUser.id,
  };

  timing?.record({
    detail: "department+university",
    durationMs: performance.now() - contextStart,
    phase: "context",
  });

  return context;
}

const resourceInclude = {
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
  quizOptions: {
    orderBy: { sortOrder: "asc" as const },
    select: { answerCount: true, id: true, text: true },
  },
  files: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      fileName: true,
      label: true,
      mimeType: true,
      pageCount: true,
      sizeBytes: true,
      url: true,
      uploadedDocument: {
        select: {
          previewPages: {
            orderBy: { pageNumber: "asc" as const },
            select: { blurhash: true, height: true, imageUrl: true, pageNumber: true, width: true },
            take: 10,
          },
        },
      },
    },
    take: 1,
  },
  _count: {
    select: {
      bookmarks: true,
      downloads: true,
      views: true,
    },
  },
} satisfies Prisma.ResourceInclude;

type HomeResource = Prisma.ResourceGetPayload<{ include: typeof resourceInclude }>;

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
      {
        resourceIds,
        userId,
      },
    );

    return new Set(likedResourceIds);
  } catch {
    return new Set<string>();
  }
}

function applyViewerLikedToFeedPage(
  page: StudentHomeFeedPage,
  likedResourceIds: Set<string>,
): StudentHomeFeedPage {
  if (likedResourceIds.size === 0) {
    return page;
  }

  return {
    ...page,
    items: page.items.map((item) => ({
      ...item,
      viewerLiked: likedResourceIds.has(item.id),
    })),
  };
}

function applyViewerBookmarkedToFeedPage(
  page: StudentHomeFeedPage,
  bookmarkedResourceIds: Set<string>,
): StudentHomeFeedPage {
  if (bookmarkedResourceIds.size === 0) {
    return page;
  }

  return {
    ...page,
    items: page.items.map((item) => ({
      ...item,
      viewerBookmarked: bookmarkedResourceIds.has(item.id),
    })),
  };
}

async function getViewerBookmarkedPostIds(resourceIds: string[], userId: string) {
  if (resourceIds.length === 0) return new Set<string>();

  const postBookmarkDelegate = (
    prisma as typeof prisma & {
      postBookmark?: typeof prisma.postBookmark;
    }
  ).postBookmark;

  if (!postBookmarkDelegate) {
    console.warn("[student-home] postBookmark delegate unavailable; skipping bookmark state");
    return new Set<string>();
  }

  const bookmarks = await postBookmarkDelegate.findMany({
    where: {
      resourceId: { in: resourceIds },
      userId,
    },
    select: { resourceId: true },
  });

  return new Set(bookmarks.map((bookmark) => bookmark.resourceId));
}

async function getViewerPollVotes(resourceIds: string[], userId: string) {
  if (resourceIds.length === 0) return new Map<string, string>();

  const votes = await prisma.pollVote.findMany({
    where: { resourceId: { in: resourceIds }, userId },
    select: { optionId: true, resourceId: true },
  });

  return new Map(votes.map((vote) => [vote.resourceId, vote.optionId]));
}

async function getViewerQuizAnswers(resourceIds: string[], userId: string) {
  const empty = new Map<
    string,
    { correctOptionId: string | null; isCorrect: boolean; optionId: string }
  >();
  if (resourceIds.length === 0) return empty;

  const answers = await prisma.quizPostAnswer.findMany({
    where: { resourceId: { in: resourceIds }, userId },
    select: { isCorrect: true, optionId: true, resourceId: true },
  });
  if (answers.length === 0) return empty;

  const correctOptions = await prisma.quizPostOption.findMany({
    where: {
      isCorrect: true,
      resourceId: { in: answers.map((answer) => answer.resourceId) },
    },
    select: { id: true, resourceId: true },
  });
  const correctOptionByResource = new Map(
    correctOptions.map((option) => [option.resourceId, option.id]),
  );

  return new Map(
    answers.map((answer) => [
      answer.resourceId,
      {
        correctOptionId: correctOptionByResource.get(answer.resourceId) ?? null,
        isCorrect: answer.isCorrect,
        optionId: answer.optionId,
      },
    ]),
  );
}

function getBaseWhere(now = new Date()): Prisma.ResourceWhereInput {
  return publishedResourceWhere(now);
}

function getFeedSeenKey(userId: string) {
  return `studora:feed:seen:${userId}`;
}

export async function getStudentFeedSeenResourceIds(userId: string, seenWindowMs = FEED_SEEN_TTL_SECONDS * 1000) {
  if (!redis) return [];

  try {
    return await redis.zrange<string[]>(
      getFeedSeenKey(userId),
      Date.now() - seenWindowMs,
      "+inf",
      { byScore: true },
    );
  } catch (error) {
    console.error("[student-home] feed seen read failed", error);
    return [];
  }
}

function getSameDepartmentFilters({
  department,
  departmentId,
}: {
  department: { code: string; name: string } | null;
  departmentId?: string | null;
}): Prisma.ResourceWhereInput[] {
  return [
    ...(departmentId
      ? [
          {
            course: {
              departmentId,
              isActive: true,
              deletedAt: null,
            },
          },
        ]
      : []),
    ...(department?.code
      ? [
          {
            course: {
              department: {
                code: { equals: department.code, mode: "insensitive" as const },
              },
              isActive: true,
              deletedAt: null,
            },
          },
          {
            pastQuestion: {
              is: {
                department: { contains: department.code, mode: "insensitive" as const },
              },
            },
          },
        ]
      : []),
    ...(department?.name
      ? [
          {
            course: {
              department: {
                name: { contains: department.name, mode: "insensitive" as const },
              },
              isActive: true,
              deletedAt: null,
            },
          },
          {
            pastQuestion: {
              is: {
                department: { contains: department.name, mode: "insensitive" as const },
              },
            },
          },
        ]
      : []),
  ];
}

function getMyUniversityDepartmentFilters({
  department,
  departmentId,
  studentUniversityId,
}: {
  department: { code: string; name: string } | null;
  departmentId?: string | null;
  studentUniversityId?: string | null;
}): Prisma.ResourceWhereInput[] {
  return [
    ...(departmentId && studentUniversityId
      ? [
          {
            course: {
              departmentId,
              universityId: studentUniversityId,
              isActive: true,
              deletedAt: null,
            },
          },
        ]
      : []),
    ...(studentUniversityId && department?.code
      ? [
          {
            universityId: studentUniversityId,
            pastQuestion: {
              is: {
                department: { contains: department.code, mode: "insensitive" as const },
              },
            },
          },
        ]
      : []),
    ...(studentUniversityId && department?.name
      ? [
          {
            universityId: studentUniversityId,
            pastQuestion: {
              is: {
                department: { contains: department.name, mode: "insensitive" as const },
              },
            },
          },
        ]
      : []),
  ];
}

function getFeedWhere({
  context,
  seenResourceIds = [],
  tab,
}: {
  context: Awaited<ReturnType<typeof getStudentHomeContext>>;
  seenResourceIds?: string[];
  tab: StudentHomeFeedTab;
}): Prisma.ResourceWhereInput {
  const baseWhere = getBaseWhere();
  const sameDepartmentFilters = getSameDepartmentFilters(context);
  const myUniversityDepartmentFilters = getMyUniversityDepartmentFilters(context);
  const seenFilter =
    seenResourceIds.length > 0
      ? {
          id: {
            notIn: seenResourceIds,
          },
        }
      : {};

  const scopedWhere = tab === "across-universities"
    ? {
        ...baseWhere,
        ...seenFilter,
        visibility: {
          in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY],
        },
        AND: [
          {
            OR: [
              ...(sameDepartmentFilters.length > 0 ? sameDepartmentFilters : []),
              { kind: { in: [PostKind.TEXT, PostKind.POLL, PostKind.QUIZ] } },
            ],
          },
          ...(context.studentUniversityId
            ? [{ universityId: { not: context.studentUniversityId } }]
            : []),
        ],
      }
    : {
        ...baseWhere,
        ...seenFilter,
        visibility: {
          in: [
            ResourceVisibility.PUBLIC,
            ResourceVisibility.STUDENTS_ONLY,
            ResourceVisibility.COURSE_ONLY,
          ],
        },
        AND: [
          myUniversityDepartmentFilters.length > 0 || context.studentUniversityId
            ? {
                OR: [
                  ...myUniversityDepartmentFilters,
                  ...(context.studentUniversityId
                    ? [
                        {
                          kind: { in: [PostKind.TEXT, PostKind.POLL, PostKind.QUIZ] },
                          universityId: context.studentUniversityId,
                        },
                      ]
                    : []),
                ],
              }
            : { slug: "__no_department_match__" },
        ],
      };
  return { AND: [baseWhere, scopedWhere, resourceVisibilityWhere(context.courseIds)], notInterestedUsers: { none: { userId: context.userId } } };
}

/**
 * getFeedWhere is shaped for the WEB student-dashboard feed specifically —
 * it requires the resource's course/department to match the student's own
 * department, falling back to an impossible filter when there's no
 * department context. The mobile feed (getMobileHomeFeedPage) has no such
 * restriction, so validating mobile impressions against getFeedWhere was
 * silently dropping most cross-department mobile feed items before they
 * ever reached the "seen" set — they'd never get excluded and would keep
 * reappearing. This mirrors the mobile feed's own actual eligibility
 * instead (getBaseWhere + its visibility filter, no department filter).
 */
function getMobileFeedValidityWhere(resourceIds: string[]): Prisma.ResourceWhereInput {
  return {
    ...getMobileFeedBaseWhere(),
    id: { in: resourceIds },
    visibility: { in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY] },
  };
}

export async function recordStudentHomeFeedImpressions({
  resourceIds,
  user,
  source = "web",
}: {
  resourceIds: string[];
  user?: StudentUser;
  source?: "web" | "mobile";
}) {
  const uniqueResourceIds = Array.from(
    new Set(
      resourceIds
        .filter((resourceId) => typeof resourceId === "string")
        .map((resourceId) => resourceId.trim())
        .filter(Boolean),
    ),
  ).slice(0, MAX_IMPRESSION_RESOURCE_IDS);

  if (uniqueResourceIds.length === 0) {
    return { accepted: 0, stored: false };
  }

  const context = source === "mobile" && user ? null : await getStudentHomeContext({ user });
  const validResources = await prisma.resource.findMany({
    where:
      source === "mobile"
        ? getMobileFeedValidityWhere(uniqueResourceIds)
        : {
            id: { in: uniqueResourceIds },
            OR: [
              getMobileFeedValidityWhere(uniqueResourceIds),
              getFeedWhere({ context: context!, tab: "my-university" }),
              getFeedWhere({ context: context!, tab: "across-universities" }),
            ],
          },
    select: { id: true },
  });
  const validResourceIds = validResources.map((resource) => resource.id);

  if (!redis || validResourceIds.length === 0) {
    return { accepted: validResourceIds.length, stored: false };
  }

  try {
    const now = Date.now();
    const seenKey = getFeedSeenKey(user?.id ?? context!.userId);

    // Only ids that weren't already in the "seen" set count as a fresh
    // impression for view-count purposes — otherwise scrolling back and
    // forth over the same card would inflate Resource.viewCount every time
    // it re-enters the viewport, since the client-side batcher has no
    // "already sent this session" memory of its own.
    const newlySeenResourceIds = await redis.eval<string[], string[]>(RECORD_FEED_IMPRESSIONS, [seenKey],
      [String(now), String(FEED_SEEN_TTL_SECONDS), String(FEED_SEEN_MAX_IDS), ...validResourceIds]);

    if (newlySeenResourceIds.length > 0) {
      await prisma.resource.updateMany({
        where: { id: { in: newlySeenResourceIds } },
        data: { viewCount: { increment: 1 } },
      });
    }

    return { accepted: validResourceIds.length, stored: true };
  } catch (error) {
    console.error("[student-home] feed seen write failed", error);
    return { accepted: validResourceIds.length, stored: false };
  }
}

function mapResources({
  forceUniversity,
  registeredUniversityName,
  resources,
  profileImageUrls,
  studentUniversity,
  viewerPollVotes,
  viewerQuizAnswers,
  verifiedUserIds,
  subscriptionBadgeUserIds = new Set<string>(),
}: {
  forceUniversity?: boolean;
  profileImageUrls: Map<string, string>;
  registeredUniversityName?: string | null;
  resources: HomeResource[];
  studentUniversity?: { name: string; shortName: string | null } | null;
  viewerPollVotes: Map<string, string>;
  viewerQuizAnswers: Map<
    string,
    { correctOptionId: string | null; isCorrect: boolean; optionId: string }
  >;
  verifiedUserIds: Set<string>;
  subscriptionBadgeUserIds?: Set<string>;
}): StudentDashboardFeedItem[] {
  return resources.map((resource, index): StudentDashboardFeedItem => {
    const authorName = getAuthorName(resource.author);
    const authorImageUrl = getResolvedProfileImageUrl({
      fallbackUrl: resource.author?.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: resource.author?.id,
    });
    const firstFile = resource.files[0];
    const resourceKind = resource.kind ?? PostKind.RESOURCE;
    const kindLabel =
      resourceKind === PostKind.TEXT
        ? "Discussion"
        : resourceKind === PostKind.POLL
          ? "Poll"
          : resourceKind === PostKind.QUIZ
            ? "Quiz"
            : resource.type
              ? formatResourceType(resource.type)
              : "Resource";
    const courseCode = resource.course?.code ?? kindLabel;
    const courseTitle = resource.course?.title ?? kindLabel;
    const levelLabel =
      resource.course?.level?.code ?? resource.course?.level?.name ?? "General";
    const studentUniversityName =
      registeredUniversityName ||
      studentUniversity?.shortName ||
      studentUniversity?.name;
    const resourceUniversityName =
      resource.pastQuestion?.institutionName ||
      resource.university.shortName ||
      resource.university.name;
    const universityName = forceUniversity
      ? resourceUniversityName || studentUniversityName || undefined
      : studentUniversityName || resourceUniversityName || undefined;

    return {
      id: resource.id,
      author: authorName,
      authorId: resource.author?.id ?? null,
      authorHandle: resource.author ? getAuthorHandle(resource.author) : "@studora",
      authorImageUrl,
      authorProfileHref: getAuthorProfileHref({
        authorId: resource.author?.id ?? null,
        departmentCode: resource.course?.department?.code,
        fallback: authorName,
      }),
      authorVerified: resource.author?.id
        ? verifiedUserIds.has(resource.author.id)
        : false,
      subscriptionBadge: Boolean(resource.author?.id && subscriptionBadgeUserIds.has(resource.author.id)),
      departmentName: resource.course?.department?.name ?? resource.course?.department?.code ?? "",
      levelLabel: resource.course?.level?.name ?? resource.course?.level?.code ?? "",
      previewPages: firstFile?.uploadedDocument?.previewPages ?? [],
      badge: kindLabel,
      category: courseCode,
      code: courseTitle,
      comments: formatCompactNumber(resource.commentCount),
      departmentInitials: getInitials(authorName),
      departmentTone: feedTones[index % feedTones.length],
      description:
        resource.description ??
        `A ${resource.type ? formatResourceType(resource.type).toLowerCase() : "post"} resource for ${courseCode}.`,
      fileSize: formatFileSize(firstFile?.sizeBytes),
      fileUrl: firstFile?.url ?? null,
      href: `/student/post/${resource.id}`,
      isPdf: Boolean(firstFile?.mimeType?.includes("pdf")),
      likes: formatCompactNumber(resource.reactionCount),
      meta: levelLabel,
      pages: formatPages(firstFile?.pageCount),
      previewHref:
        resourceKind === PostKind.RESOURCE
          ? `/student/home?document=${resource.id}`
          : `/student/post/${resource.id}`,
      previewBody: getPreviewBody(resource.description, resource.tags),
      previewTitle: firstFile?.label || firstFile?.fileName || resource.title,
      reposts: formatCompactNumber(resource.repostCount),
      time: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
      title: resource.title,
      universityAbbreviation: getUniversityAbbreviation(universityName),
      universityName,
      universityId: resource.universityId,
      views: formatCompactNumber(resource.viewCount || resource._count.views),
      kind: resourceKind,
      mediaUrl:
        resourceKind === PostKind.TEXT && firstFile?.url ? firstFile.url : null,
      pollOptions: resource.pollOptions,
      quizOptions: resource.quizOptions,
      thumbnailUrl: resource.thumbnailUrl ?? (firstFile?.mimeType?.startsWith("image/") ? firstFile.url : null),
      viewerPollVoteOptionId: viewerPollVotes.get(resource.id) ?? null,
      viewerQuizAnswer: viewerQuizAnswers.get(resource.id) ?? null,
    };
  });
}

// Guests can preview general student content, but never course-only resources.
export async function getGuestHomeFeed(courseId?: string) {
  const resources = await prisma.resource.findMany({
    where: {
      AND: [publishedResourceWhere(), { visibility: { in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY] } }],
      ...(courseId ? { courseId } : {}),
    },
    include: resourceInclude,
    // PostKind is a PostgreSQL enum with RESOURCE first, so prioritize resources
    // before applying the guest limit (not just within the returned page).
    orderBy: [{ kind: "asc" }, { createdAt: "desc" }, { id: "desc" }],
    take: 12,
  });
  // The shared student mapper falls back to email when no public name exists.
  // Anonymous previews must never use that private fallback.
  for (const resource of resources) {
    if (resource.author) resource.author.email = "";
  }
  const items = mapResources({
    resources,
    profileImageUrls: new Map(),
    viewerPollVotes: new Map(),
    viewerQuizAnswers: new Map(),
    verifiedUserIds: new Set(),
  });
  return items.map((item) => ({
    ...item,
    // Do not serialize original document URLs into the anonymous page.
    fileUrl: item.fileUrl ? "/login" : null,
    guestAuthHref: `/login?redirect_url=${encodeURIComponent(item.href)}`,
  }));
}

export async function getStudentHomeFeedItemForResource({
  context,
  forceUniversity = false,
  resourceId,
}: {
  context: Awaited<ReturnType<typeof getStudentHomeContext>>;
  forceUniversity?: boolean;
  resourceId: string;
}) {
  const resource = await prisma.resource.findFirst({
    where: { id: resourceId, AND: [publishedResourceWhere(), resourceVisibilityWhere(context.courseIds)] },
    include: resourceInclude,
  });

  if (!resource) return null;

  const authorIds = resource.author?.id ? [resource.author.id] : [];
  const [
    verifiedUserIds,
    subscriptionBadgeUserIds,
    profileImageUrls,
    likedResourceIds,
    bookmarkedResourceIds,
    viewerPollVotes,
    viewerQuizAnswers,
  ] = await Promise.all([
    getApprovedVerificationUserIds(authorIds),
    getProSubscriptionBadgeUserIds(authorIds),
    getLatestProfileImageUrls(authorIds),
    getViewerLikedResourceIds([resource.id], context.userId),
    getViewerBookmarkedPostIds([resource.id], context.userId),
    getViewerPollVotes([resource.id], context.userId),
    getViewerQuizAnswers([resource.id], context.userId),
  ]);

  const [item] = mapResources({
    forceUniversity,
    profileImageUrls,
    registeredUniversityName: null,
    resources: [resource],
    studentUniversity: context.studentUniversity,
    viewerPollVotes,
    viewerQuizAnswers,
    verifiedUserIds,
    subscriptionBadgeUserIds,
  });

  return item
    ? {
        ...item,
        viewerBookmarked: bookmarkedResourceIds.has(item.id),
        viewerLiked: likedResourceIds.has(item.id),
      }
    : null;
}

export async function getStudentHomeFeedPage({
  context,
  cursor,
  includeSeen = false,
  limit = DEFAULT_PAGE_SIZE,
  timing,
  tab,
}: {
  context?: Awaited<ReturnType<typeof getStudentHomeContext>>;
  cursor?: string | null;
  includeSeen?: boolean;
  limit?: number;
  timing?: StudentHomeTiming;
  tab: StudentHomeFeedTab;
}): Promise<StudentHomeFeedPage> {
  const resolvedContext =
    context ?? (await getStudentHomeContext({ timing }));
  const pageSize = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);
  // Use the same discovery query and hydration as native, including ranking,
  // university scope, live counts, visibility, and chronological cursors.
  if (tab === "for-you" || tab === "my-university") {
    const feedOptions = {
      userId: resolvedContext.userId,
      studentUniversityId: resolvedContext.studentUniversityId,
      cursor,
      limit: pageSize,
      tab: tab === "for-you" ? "for-you" as const : "university" as const,
      seenWindowMs: 24 * 60 * 60 * 1000,
      excludeOpenedResources: false,
    };
    let page = await getMobileHomeFeedPage({
      ...feedOptions,
      scope: includeSeen ? "older" : "fresh",
    });
    // A depleted discovery pool is not an empty library. Keep the first screen
    // useful, and preserve the older cursor stream for subsequent requests.
    if (!includeSeen && !cursor && page.items.length === 0) {
      page = await getMobileHomeFeedPage({ ...feedOptions, scope: "older" });
    }
    const items = mapResources({
      forceUniversity: true,
      resources: page.items,
      profileImageUrls: new Map(),
      subscriptionBadgeUserIds: new Set(page.items.flatMap(item => item.author?.subscriptionBadge ? [item.author.id] : [])),
      verifiedUserIds: new Set(page.items.flatMap((item) => item.author?.isVerified ? [item.author.id] : [])),
      viewerPollVotes: new Map(page.items.flatMap((item) => item.viewerPollVoteOptionId ? [[item.id, item.viewerPollVoteOptionId]] : [])),
      viewerQuizAnswers: new Map(page.items.flatMap((item) => item.viewerQuizAnswer ? [[item.id, item.viewerQuizAnswer]] : [])),
    });
    return {
      nextCursor: page.nextCursor,
      showingOlder: page.scope === "older",
      items: items.map((item, index) => ({
        ...item,
        likes: formatCompactNumber(page.items[index].stats.likes),
        comments: formatCompactNumber(page.items[index].stats.comments),
        viewerLiked: page.items[index].viewerLiked,
        viewerBookmarked: page.items[index].viewerBookmarked,
      })),
    };
  }
  const seenResourceIds = includeSeen
    ? []
    : await getStudentFeedSeenResourceIds(resolvedContext.userId);
  const getFresh = () =>
    getStudentHomeFeedPageFresh({
      context: resolvedContext,
      cursor,
      pageSize,
      seenResourceIds,
      tab,
      timing,
    });

  let page =
    includeSeen || seenResourceIds.length > 0
      ? await getFresh()
      : await cachedJson({
          key: [
            tab,
            resolvedContext.userId,
            resolvedContext.studentUniversityId ?? "no-university",
            resolvedContext.departmentId ?? "no-department",
            [...resolvedContext.courseIds].sort().join(","),
            cursor ?? "first",
            pageSize,
            "eligibility-v2",
          ].join(":"),
          onTiming: (event) =>
            timing?.record({
              detail: `${event.phase}:${event.status}`,
              durationMs: event.durationMs,
              phase: "redis",
            }),
          scope: "student-home",
          ttlSeconds: 45,
          getFresh,
        });
  // Cached content never bypasses current moderation/enrollment/dismissal rules.
  if (page.items.length) {
    const visible = await prisma.resource.findMany({
      where: { id: { in: page.items.map((item) => item.id) }, notInterestedUsers: { none: { userId: resolvedContext.userId } },
        AND: [publishedResourceWhere(), resourceVisibilityWhere(resolvedContext.courseIds)] },
      select: { id: true },
    });
    const visibleIds = new Set(visible.map((item) => item.id));
    page = { ...page, items: page.items.filter((item) => visibleIds.has(item.id)) };
  }
  const pageResourceIds = page.items.map((item) => item.id);
  const [likedResourceIds, bookmarkedResourceIds, viewerPollVotes, viewerQuizAnswers] = await Promise.all([
    getViewerLikedResourceIds(pageResourceIds, resolvedContext.userId),
    getViewerBookmarkedPostIds(pageResourceIds, resolvedContext.userId),
    getViewerPollVotes(pageResourceIds, resolvedContext.userId),
    getViewerQuizAnswers(pageResourceIds, resolvedContext.userId),
  ]);

  const hydratedPage = {
    ...page,
    items: page.items.map((item) => ({
      ...item,
      viewerPollVoteOptionId: viewerPollVotes.get(item.id) ?? item.viewerPollVoteOptionId,
      viewerQuizAnswer: viewerQuizAnswers.get(item.id) ?? item.viewerQuizAnswer,
    })),
  };

  return applyViewerBookmarkedToFeedPage(
    applyViewerLikedToFeedPage(hydratedPage, likedResourceIds),
    bookmarkedResourceIds,
  );
}

async function getStudentHomeFeedPageFresh({
  context,
  cursor,
  pageSize,
  seenResourceIds,
  timing,
  tab,
}: {
  context: Awaited<ReturnType<typeof getStudentHomeContext>>;
  cursor?: string | null;
  pageSize: number;
  seenResourceIds?: string[];
  timing?: StudentHomeTiming;
  tab: StudentHomeFeedTab;
}): Promise<StudentHomeFeedPage> {
  const where = getFeedWhere({ context, seenResourceIds, tab });

  const prismaStart = performance.now();
  const resources = await prisma.resource.findMany({
    where: { AND: [where, await feedCursorWhere(cursor)] },
    include: resourceInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: pageSize + 1,
  });
  timing?.record({
    detail: `feed:${tab}`,
    durationMs: performance.now() - prismaStart,
    phase: "prisma",
  });
  const pageResources = resources.slice(0, pageSize);
  const authorIds = pageResources
    .map((resource) => resource.author?.id)
    .filter(Boolean) as string[];
  const [verifiedUserIds, subscriptionBadgeUserIds, profileImageUrls] = await Promise.all([
    getApprovedVerificationUserIds(authorIds),
    getProSubscriptionBadgeUserIds(authorIds),
    getLatestProfileImageUrls(authorIds),
  ]);

  return {
    items: mapResources({
      forceUniversity: tab === "across-universities",
      profileImageUrls,
      registeredUniversityName: null,
      resources: pageResources,
      studentUniversity: context.studentUniversity,
      viewerPollVotes: new Map(),
      viewerQuizAnswers: new Map(),
      verifiedUserIds,
      subscriptionBadgeUserIds,
    }),
    nextCursor: resources.length > pageSize ? encodeFeedCursor(pageResources[pageResources.length - 1]) : null,
  };
}

export async function getStudentHomeRightRailData({
  context,
  timing,
}: {
  context?: Awaited<ReturnType<typeof getStudentHomeContext>>;
  timing?: StudentHomeTiming;
} = {}): Promise<StudentDashboardRightRailData> {
  const resolvedContext =
    context ?? (await getStudentHomeContext({ timing }));

  return cachedJson({
    key: [
      resolvedContext.studentUniversityId ?? "no-university",
      resolvedContext.departmentId ?? "no-department",
    ].join(":"),
    onTiming: (event) =>
      timing?.record({
        detail: `right-rail:${event.phase}:${event.status}`,
        durationMs: event.durationMs,
        phase: "redis",
      }),
    scope: "student-home",
    ttlSeconds: 120,
    getFresh: () => getStudentHomeRightRailDataFresh(resolvedContext, timing),
  });
}

async function getStudentHomeRightRailDataFresh(
  context: Awaited<ReturnType<typeof getStudentHomeContext>>,
  timing?: StudentHomeTiming,
): Promise<StudentDashboardRightRailData> {
  const baseWhere = getBaseWhere();
  const myUniversityDepartmentFilters = getMyUniversityDepartmentFilters(context);

  const prismaStart = performance.now();
  const [resources, topContributors] = await Promise.all([
    prisma.resource.findMany({
      where: {
        ...baseWhere,
        visibility: {
          in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY],
        },
        AND: [
          ...(myUniversityDepartmentFilters.length > 0
            ? [{ OR: myUniversityDepartmentFilters }]
            : [{ slug: "__no_department_match__" }]),
        ],
      },
      include: resourceInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 20,
    }),
    prisma.user.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
        authoredResources: {
          some: {
            ...baseWhere,
            ...(context.studentUniversityId
              ? { universityId: context.studentUniversityId }
              : {}),
            visibility: {
              in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY],
            },
          },
        },
      },
      select: {
        email: true,
        firstName: true,
        id: true,
        imageUrl: true,
        lastName: true,
        username: true,
        studentProfile: {
          select: {
            department: {
              select: {
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            authoredResources: true,
          },
        },
      },
      orderBy: {
        authoredResources: {
          _count: "desc",
        },
      },
      take: 4,
    }),
  ]);
  timing?.record({
    detail: "right-rail",
    durationMs: performance.now() - prismaStart,
    phase: "prisma",
  });
  const campusTrends = [...resources]
    .sort((left, right) => getResourceEngagement(right) - getResourceEngagement(left))
    .slice(0, 5)
    .map((resource) => ({
      title: resource.course?.title ?? resource.title,
      context: resource.course?.department?.name
        ? `Trending in ${resource.course.department.name}`
        : `Trending in ${resource.type ? formatResourceType(resource.type) : "Posts"}`,
      posts: formatCompactNumber(getResourceEngagement(resource)),
      href: `/student/post/${resource.id}`,
    }));
  const courseTrendMap = new Map<
    string,
    { code: string; engagement: number; href: string; resources: number; title: string }
  >();

  for (const resource of resources) {
    if (!resource.course?.code) continue;

    const existing = courseTrendMap.get(resource.course.code);
    courseTrendMap.set(resource.course.code, {
      code: resource.course.code,
      title: resource.course.title,
      resources: (existing?.resources ?? 0) + 1,
      engagement: (existing?.engagement ?? 0) + getResourceEngagement(resource),
      href: `/student/courses/${resource.course.code.replace(/\s+/g, "")}`,
    });
  }

  const contributorImageUrls = await getLatestProfileImageUrls(
    topContributors.map((contributor) => contributor.id),
  );

  return {
    campusTrends,
    topContributors: topContributors.map((contributor, index) => {
      const name = getAuthorName(contributor);

      return {
        name,
        handle: getAuthorHandle(contributor),
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: contributor.imageUrl,
          latestImageUrls: contributorImageUrls,
          userId: contributor.id,
        }),
        meta:
          contributor.studentProfile?.department?.name ??
          `${formatCompactNumber(contributor._count.authoredResources)} uploads`,
        initials: getInitials(name),
        href: `/student/user-profile/${contributor.id}`,
        tone: contributorTones[index % contributorTones.length],
        topContributor: index === 0,
      };
    }),
    trendingCourses: [...courseTrendMap.values()]
      .sort((left, right) => right.engagement - left.engagement)
      .slice(0, 4)
      .map((course) => ({
        code: course.code,
        title: course.title,
        resources: formatCompactNumber(course.resources),
        href: course.href,
    })),
  };
}
