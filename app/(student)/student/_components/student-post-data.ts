import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import {
  EnrollmentStatus,
  PostKind,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { ConvexHttpClient } from "convex/browser";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { cachedJson } from "@/lib/redis";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { isUserApprovedVerified } from "@/lib/user-verifications";
import { api } from "@/convex/_generated/api";

const visibleResourceWhere = {
  deletedAt: null,
  status: ResourceStatus.APPROVED,
  visibility: {
    in: [
      ResourceVisibility.PUBLIC,
      ResourceVisibility.STUDENTS_ONLY,
      ResourceVisibility.COURSE_ONLY,
    ],
  },
};

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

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
  if (!sizeBytes || sizeBytes <= 0) {
    return "File";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = sizeBytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const maximumFractionDigits = size >= 10 || unitIndex === 0 ? 0 : 1;

  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits,
  }).format(size)} ${units[unitIndex]}`;
}

function formatPages(pageCount: number | null | undefined) {
  if (!pageCount || pageCount <= 0) {
    return "PDF";
  }

  return `${pageCount} page${pageCount === 1 ? "" : "s"}`;
}

function formatRelativeTime(date: Date | null | undefined) {
  if (!date) {
    return "Recently";
  }

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });
}

function formatDateTime(date: Date) {
  return date.toLocaleString("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric",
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

function getStringField(value: unknown, keys: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;

  for (const key of keys) {
    const field = record[key];
    if (typeof field === "string" && field.trim()) {
      return field.trim();
    }
  }

  return null;
}

function getObjectField(value: unknown, key: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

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

function getRegisteredUniversityName(user: Awaited<ReturnType<typeof requireStudentUser>>) {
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

function getAuthorProfileHref({
  authorId,
  departmentCode,
  fallback,
}: {
  authorId: string | null;
  departmentCode?: string | null;
  fallback: string;
}) {
  if (departmentCode) {
    return `/student/user-profile/dept-${encodeURIComponent(departmentCode.toLowerCase())}`;
  }

  if (authorId) {
    return `/student/user-profile/${authorId}`;
  }

  return `/student/user-profile/${encodeURIComponent(
    fallback.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  )}`;
}

export type StudentPostReply = {
  subscriptionBadge?: boolean;
  id: string;
  authorUserId: string | null;
  author: string;
  handle: string;
  avatarImageUrl: string | null;
  avatarInitials: string;
  profileHref?: string;
  body: string;
  likes: string;
  viewerLiked?: boolean;
  time: string;
};

export type StudentPostComment = StudentPostReply & {
  replies: StudentPostReply[];
};

export type StudentPostRelatedResource = {
  id: string;
  badge: string;
  category: string;
  href: string;
  meta: string;
  title: string;
};

export type StudentPostContributor = {
  id: string;
  href: string;
  name: string;
  handle: string;
  imageUrl: string | null;
  initials: string;
  meta: string;
};

export type StudentPost = {
  subscriptionBadge?: boolean;
  id: string;
  authorMeta: string;
  author: string;
  authorId: string | null;
  authorImageUrl: string | null;
  authorProfileHref: string;
  authorVerified: boolean;
  avatarInitials: string;
  badge: string;
  category: string;
  comments: string;
  commentCount: number;
  courseTitle: string;
  description: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  handle: string;
  likes: string;
  viewerLiked?: boolean;
  viewerBookmarked?: boolean;
  pages: string;
  postedAt: string;
  previewHref: string;
  reposts: string;
  tags: string[];
  timestamp: string;
  title: string;
  fileUrl?: string | null;
  levelLabel?: string;
  departmentName?: string;
  previewPages?: { imageUrl: string; width: number; height: number; pageNumber: number; blurhash?: string | null }[];
  thumbnailUrl?: string | null;
  universityName: string;
  universityId?: string;
  views: string;
  viewerSubscriptionBadge?: boolean;
  viewerImageUrl: string | null;
  viewerInitials: string;
  viewerUserId: string;
  commentsList: StudentPostComment[];
  kind: "RESOURCE" | "TEXT" | "POLL" | "QUIZ";
  mediaUrl: string | null;
  pollOptions: { id: string; text: string; voteCount: number }[];
  quizOptions: { answerCount: number; id: string; text: string }[];
  relatedResources: StudentPostRelatedResource[];
  topContributors: StudentPostContributor[];
  viewerPollVoteOptionId: string | null;
  viewerQuizAnswer: {
    correctOptionId: string | null;
    isCorrect: boolean;
    optionId: string;
  } | null;
};

type ConvexResourceComment = {
  _id: string;
  authorUserId: string;
  body: string;
  createdAt: number;
  parentCommentId?: string;
};

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;

  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

async function getViewerLikedResource(resourceId: string, userId: string) {
  const convex = getConvexClient();

  if (!convex) {
    return false;
  }

  try {
    const likedResourceIds = await convex.query(
      api.resourceReactions.getViewerLikedMany,
      {
        resourceIds: [resourceId],
        userId,
      },
    );

    return likedResourceIds.includes(resourceId);
  } catch {
    return false;
  }
}

async function getViewerPollVote(resourceId: string, userId: string) {
  const vote = await prisma.pollVote.findUnique({
    where: { resourceId_userId: { resourceId, userId } },
    select: { optionId: true },
  });

  return vote?.optionId ?? null;
}

async function getViewerQuizAnswer(resourceId: string, userId: string) {
  const answer = await prisma.quizPostAnswer.findUnique({
    where: { resourceId_userId: { resourceId, userId } },
    select: { isCorrect: true, optionId: true },
  });

  if (!answer) return null;

  const correctOption = await prisma.quizPostOption.findFirst({
    where: { isCorrect: true, resourceId },
    select: { id: true },
  });

  return {
    correctOptionId: correctOption?.id ?? null,
    isCorrect: answer.isCorrect,
    optionId: answer.optionId,
  };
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
    "Studora user"
  );
}

function getAuthorHandle(author: { email: string; username: string | null } | null) {
  if (author?.username) {
    return `@${author.username}`;
  }

  const emailHandle = author?.email.split("@")[0];

  return emailHandle ? `@${emailHandle}` : "@studora";
}

export async function getResourceComments(resourceId: string, viewerUserId?: string): Promise<StudentPostComment[]> {
  const convex = getConvexClient();

  if (!convex) {
    return [];
  }

  try {
    const comments = (await convex.query(api.comments.listByResource, {
      resourceId,
      limit: 80,
    })) as ConvexResourceComment[];

    if (comments.length === 0) {
      return [];
    }

    const reactions = viewerUserId ? await convex.query(api.commentReactions.getSummaryMany, {
      commentIds: comments.map((comment) => comment._id as import("@/convex/_generated/dataModel").Id<"comments">),
      userId: viewerUserId,
    }) : {};

    const users = await prisma.user.findMany({
      where: {
        id: { in: [...new Set(comments.map((comment) => comment.authorUserId))] },
      },
      select: {
        email: true,
        firstName: true,
        id: true,
        imageUrl: true,
        lastName: true,
        username: true,
      },
    });
    const usersById = new Map(users.map((user) => [user.id, user]));
    const [profileImageUrls, subscriptionBadgeUserIds] = await Promise.all([getLatestProfileImageUrls(users.map(user => user.id)), getProSubscriptionBadgeUserIds(users.map(user => user.id))]);
    const repliesByParentId = new Map<string, StudentPostReply[]>();
    const rootComments: StudentPostComment[] = [];

    for (const comment of comments) {
      const author = usersById.get(comment.authorUserId) ?? null;
      const mappedComment = {
        id: comment._id,
        authorUserId: comment.authorUserId,
        subscriptionBadge: subscriptionBadgeUserIds.has(comment.authorUserId),
        author: getAuthorName(author),
        handle: getAuthorHandle(author),
        avatarImageUrl: getResolvedProfileImageUrl({
          fallbackUrl: author?.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: author?.id,
        }),
        avatarInitials: getInitials(getAuthorName(author)),
        profileHref: author ? `/student/user-profile/${author.id}` : undefined,
        body: comment.body,
        likes: formatCompactNumber(reactions[comment._id]?.count ?? 0),
        viewerLiked: reactions[comment._id]?.viewerLiked ?? false,
        time: formatRelativeTime(new Date(comment.createdAt)),
      };

      if (comment.parentCommentId) {
        const replies = repliesByParentId.get(comment.parentCommentId) ?? [];
        replies.push(mappedComment);
        repliesByParentId.set(comment.parentCommentId, replies);
      } else {
        rootComments.push({
          ...mappedComment,
          replies: [],
        });
      }
    }

    return rootComments.map((comment) => ({
      ...comment,
      replies: repliesByParentId.get(comment.id) ?? [],
    }));
  } catch (error) {
    console.error("Failed to load Convex comments for post", resourceId, error);
    return [];
  }
}

export async function getStudentPost(
  postId: string,
  options: { includeComments?: boolean } = {},
): Promise<StudentPost | null> {
  const user = await requireStudentUser();
  const includeComments = options.includeComments ?? true;

  return cachedJson({
    key: [
      user.id,
      user.studentProfile?.universityId ?? "no-university",
      user.studentProfile?.departmentId ?? "no-department",
      postId,
      includeComments ? "with-comments" : "no-comments",
      "post-kind-v4",
    ].join(":"),
    scope: "student-post",
    ttlSeconds: 60,
    getFresh: () => getStudentPostFresh(postId, user, { includeComments }),
  });
}

async function getStudentPostFresh(
  postId: string,
  user: Awaited<ReturnType<typeof requireStudentUser>>,
  options: { includeComments: boolean },
): Promise<StudentPost | null> {
  const studentProfileId = user.studentProfile?.id;
  const studentUniversityId = user.studentProfile?.universityId;

  const [enrollments, studentUniversity] = await Promise.all([
    studentProfileId
      ? prisma.courseEnrollment.findMany({
          where: {
            studentProfileId,
            status: EnrollmentStatus.ACTIVE,
          },
          select: { courseId: true },
        })
      : Promise.resolve([]),
    studentUniversityId
      ? prisma.institution.findUnique({
          where: { id: studentUniversityId },
          select: { name: true, shortName: true },
        })
      : Promise.resolve(null),
  ]);

  const courseIds = enrollments.map((enrollment) => enrollment.courseId);

  const resource = await prisma.resource.findFirst({
    where: {
      ...visibleResourceWhere,
      OR: [...(isUuid(postId) ? [{ id: postId }] : []), { slug: postId }],
      AND: [
        {
          OR: [
            { visibility: ResourceVisibility.PUBLIC },
            { visibility: ResourceVisibility.STUDENTS_ONLY },
            ...(courseIds.length > 0
              ? [
                  {
                    visibility: ResourceVisibility.COURSE_ONLY,
                    courseId: { in: courseIds },
                  },
                ]
              : []),
          ],
        },
        {
          OR: [
            { courseId: null },
            {
              course: {
                isActive: true,
                deletedAt: null,
              },
            },
          ],
        },
      ],
    },
    include: {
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
      course: {
        select: {
          departmentId: true,
          code: true,
          id: true,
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
          institutionName: true,
        },
      },
      university: {
        select: {
          name: true,
          shortName: true,
        },
      },
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          fileName: true,
          label: true,
          mimeType: true,
          pageCount: true,
          sizeBytes: true,
          url: true,
          uploadedDocument: { select: { previewPages: {
            orderBy: { pageNumber: "asc" },
            select: { imageUrl: true, width: true, height: true, pageNumber: true, blurhash: true },
            take: 10,
          } } },
        },
        take: 1,
      },
      pollOptions: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, text: true, voteCount: true },
      },
      quizOptions: {
        orderBy: { sortOrder: "asc" },
        select: { answerCount: true, id: true, text: true },
      },
      _count: {
        select: {
          bookmarks: true,
          downloads: true,
          views: true,
        },
      },
    },
  });

  if (!resource) {
    return null;
  }

  const [commentsList, relatedResources, topContributors] = await Promise.all([
    options.includeComments ? getResourceComments(resource.id) : Promise.resolve([]),
    prisma.resource.findMany({
      where: {
        ...visibleResourceWhere,
        id: { not: resource.id },
        OR: [
          ...(resource.course?.departmentId
            ? [{ course: { departmentId: resource.course.departmentId } }]
            : []),
          ...(resource.courseId ? [{ courseId: resource.courseId }] : []),
          { universityId: resource.universityId },
        ],
      },
      include: {
        course: {
          select: {
            code: true,
            level: {
              select: {
                code: true,
                name: true,
              },
            },
            title: true,
          },
        },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
    prisma.user.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
        ...(resource.author?.id ? { id: { not: resource.author.id } } : {}),
        ...(resource.course?.departmentId || resource.universityId
          ? {
              studentProfile: {
                is: {
                  ...(resource.course?.departmentId
                    ? { departmentId: resource.course.departmentId }
                    : {}),
                  ...(resource.universityId
                    ? { universityId: resource.universityId }
                    : {}),
                },
              },
            }
          : {}),
        authoredResources: {
          some: {
            deletedAt: null,
            status: ResourceStatus.APPROVED,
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

  const firstFile = resource.files[0];
  const author =
    [resource.author?.firstName, resource.author?.lastName]
      .filter(Boolean)
      .join(" ") ||
    resource.author?.username ||
    resource.sourceName ||
    resource.author?.email ||
    "Studora Library";
  const postedDate = resource.publishedAt ?? resource.createdAt;
  const fileName = firstFile?.label || firstFile?.fileName || resource.title;
  const loadedCommentsCount = commentsList.reduce(
    (count, comment) => count + 1 + comment.replies.length,
    0,
  );
  const commentsCount = Math.max(resource.commentCount, loadedCommentsCount);
  const courseCode = resource.course?.code ?? (resource.type ? formatResourceType(resource.type) : "Post");
  const level = resource.course?.level?.code ?? resource.course?.level?.name;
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
  const registeredUniversityName = getRegisteredUniversityName(user);
  const universityName =
    registeredUniversityName ||
    studentUniversity?.shortName ||
    studentUniversity?.name ||
    resource.pastQuestion?.institutionName ||
    resource.university.shortName ||
    resource.university.name;
  const subscriptionBadgeUserIds = await getProSubscriptionBadgeUserIds([user.id, ...(resource.author?.id ? [resource.author.id] : [])]);
  const authorVerified = resource.author?.id
    ? await isUserApprovedVerified(resource.author.id)
    : false;
  const profileImageUrls = await getLatestProfileImageUrls([
    ...(resource.author?.id ? [resource.author.id] : []),
    user.id,
    ...topContributors.map((contributor) => contributor.id),
  ]);
  const [viewerLiked, viewerPollVoteOptionId, viewerQuizAnswer] = await Promise.all([
    getViewerLikedResource(resource.id, user.id),
    resourceKind === PostKind.POLL
      ? getViewerPollVote(resource.id, user.id)
      : Promise.resolve(null),
    resourceKind === PostKind.QUIZ
      ? getViewerQuizAnswer(resource.id, user.id)
      : Promise.resolve(null),
  ]);
  const postBookmarkDelegate = (
    prisma as typeof prisma & {
      postBookmark?: typeof prisma.postBookmark;
    }
  ).postBookmark;
  const viewerBookmark = postBookmarkDelegate
    ? await postBookmarkDelegate.findUnique({
        where: {
          userId_resourceId: {
            resourceId: resource.id,
            userId: user.id,
          },
        },
        select: { id: true },
      })
    : null;

  if (!postBookmarkDelegate) {
    console.warn("[student-post] postBookmark delegate unavailable; skipping bookmark state");
  }
  const authorImageUrl = getResolvedProfileImageUrl({
    fallbackUrl: resource.author?.imageUrl,
    latestImageUrls: profileImageUrls,
    userId: resource.author?.id,
  });

  return {
    id: resource.id,
    authorMeta:
      resource.course?.department?.name ??
      resource.course?.title ??
      kindLabel,
    author,
    authorId: resource.author?.id ?? null,
    authorImageUrl,
    authorProfileHref: getAuthorProfileHref({
      authorId: resource.author?.id ?? null,
      fallback: author,
    }),
    authorVerified,
    subscriptionBadge: Boolean(resource.author?.id && subscriptionBadgeUserIds.has(resource.author.id)),
    avatarInitials: getInitials(author),
    badge: kindLabel,
    category: resource.course?.code ?? kindLabel,
    comments: formatCompactNumber(commentsCount),
    commentCount: commentsCount,
    courseTitle: resource.course?.title ?? kindLabel,
    description:
      resource.description ??
      (resourceKind === PostKind.RESOURCE
        ? `A ${kindLabel.toLowerCase()} resource for ${courseCode}.`
        : ""),
    fileName,
    fileSize: formatFileSize(firstFile?.sizeBytes),
    fileType: firstFile?.mimeType?.includes("pdf")
      ? "PDF"
      : firstFile?.fileName?.split(".").pop()?.toUpperCase() || "FILE",
    handle: getAuthorHandle(resource.author),
    likes: formatCompactNumber(resource.reactionCount),
    viewerLiked,
    viewerBookmarked: Boolean(viewerBookmark),
    pages: formatPages(firstFile?.pageCount),
    postedAt: formatRelativeTime(postedDate),
    previewHref:
      resourceKind === PostKind.RESOURCE
        ? `/student/home?document=${resource.id}`
        : `/student/post/${resource.id}`,
    reposts: formatCompactNumber(resource.repostCount),
    tags: [courseCode, resource.course?.title, level, ...resource.tags]
      .filter((tag): tag is string => Boolean(tag))
      .slice(0, 5),
    timestamp: formatDateTime(postedDate),
    title: resource.title,
    universityName,
    universityId: resource.universityId,
    views: formatCompactNumber(resource.viewCount || resource._count.views),
    viewerSubscriptionBadge: subscriptionBadgeUserIds.has(user.id),
    viewerImageUrl: getResolvedProfileImageUrl({
      fallbackUrl: user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: user.id,
    }),
    viewerInitials: getInitials(getAuthorName(user)),
    viewerUserId: user.id,
    commentsList,
    kind: resourceKind,
    mediaUrl:
      (resourceKind === PostKind.TEXT || resourceKind === PostKind.RESOURCE) && firstFile?.url
        ? firstFile.url
        : null,
    thumbnailUrl: resource.thumbnailUrl ?? null,
    fileUrl: firstFile?.url ?? null,
    previewPages: firstFile?.uploadedDocument?.previewPages ?? [],
    levelLabel: resource.course?.level?.code ?? resource.course?.level?.name ?? "",
    departmentName: resource.course?.department?.name ?? "",
    pollOptions: resource.pollOptions,
    quizOptions: resource.quizOptions,
    relatedResources: relatedResources.map((item) => ({
      id: item.id,
      badge: item.type ? formatResourceType(item.type) : "Post",
      category: item.course?.code ?? (item.type ? formatResourceType(item.type) : "Post"),
      href: `/student/post/${item.id}`,
      meta: item.course?.level?.code ?? item.course?.level?.name ?? "General",
      title: item.title,
    })),
    topContributors: topContributors.map((contributor) => {
      const name = getAuthorName(contributor);

      return {
        id: contributor.id,
        href: `/student/user-profile/${contributor.id}`,
        name,
        handle: getAuthorHandle(contributor),
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: contributor.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: contributor.id,
        }),
        initials: getInitials(name),
        meta:
          contributor.studentProfile?.department?.name ??
          `${contributor._count.authoredResources} uploads`,
      };
    }),
    viewerPollVoteOptionId,
    viewerQuizAnswer,
  };
}
