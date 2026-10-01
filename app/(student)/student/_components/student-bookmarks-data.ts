import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
  type Prisma,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

const bookmarkResourceInclude = {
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
  files: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      fileName: true,
      label: true,
      pageCount: true,
      sizeBytes: true,
    },
    take: 1,
  },
  university: {
    select: {
      name: true,
      shortName: true,
    },
  },
  _count: {
    select: {
      views: true,
    },
  },
} satisfies Prisma.ResourceInclude;

type BookmarkResource = Prisma.ResourceGetPayload<{
  include: typeof bookmarkResourceInclude;
}>;

export type StudentBookmarkedPost = {
  id: string;
  author: string;
  authorHandle: string;
  authorImageUrl: string | null;
  authorInitials: string;
  authorProfileHref: string;
  authorVerified: boolean;
  badge: string;
  bookmarkedAt: string;
  category: string;
  comments: string;
  description: string;
  fileSize: string;
  href: string;
  likes: string;
  pages: string;
  previewBody: string;
  previewHref: string;
  previewTitle: string;
  reposts: string;
  timeAgo: string;
  title: string;
  universityName: string;
  universityId: string;
  viewerLiked?: boolean;
  views: string;
};

export type StudentBookmarksPageData = {
  items: StudentBookmarkedPost[];
  nextCursor: string | null;
  totalBookmarks: number;
  viewerImageUrl: string | null;
  viewerInitials: string;
  viewerUserId: string;
};

const DEFAULT_BOOKMARKS_PAGE_SIZE = 12;
const MAX_BOOKMARKS_PAGE_SIZE = 24;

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

function getInitials(value: string) {
  const parts = value
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) return "ST";

  return parts.map((part) => part[0]).join("").toUpperCase();
}

function getUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  return (
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    user.email
  );
}

function getAuthorName(author: BookmarkResource["author"], sourceName: string | null) {
  return (
    [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
    author?.username ||
    sourceName ||
    author?.email ||
    "Studora Library"
  );
}

function getAuthorHandle(author: BookmarkResource["author"]) {
  if (author?.username) return `@${author.username}`;

  const emailHandle = author?.email.split("@")[0];
  return emailHandle ? `@${emailHandle}` : "@studora";
}

function getPreviewBody(resource: BookmarkResource) {
  if (resource.description?.trim()) return resource.description;
  if (resource.tags.length > 0) {
    return `Includes ${resource.tags.slice(0, 4).join(", ")} for quick revision.`;
  }

  return "Open this resource to preview its files, save it, or download it for study.";
}

function mapBookmarkedPost({
  bookmarkedAt,
  profileImageUrls,
  resource,
  verifiedUserIds,
}: {
  bookmarkedAt: Date;
  profileImageUrls: Map<string, string>;
  resource: BookmarkResource;
  verifiedUserIds: Set<string>;
}): StudentBookmarkedPost {
  const firstFile = resource.files[0];
  const author = getAuthorName(resource.author, resource.sourceName);
  const category = resource.course?.code ?? (resource.type ? formatResourceType(resource.type) : "Post");

  return {
    id: resource.id,
    author,
    authorHandle: resource.author ? getAuthorHandle(resource.author) : "@studora",
    authorImageUrl: getResolvedProfileImageUrl({
      fallbackUrl: resource.author?.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: resource.author?.id,
    }),
    authorInitials: getInitials(author),
    authorProfileHref: resource.author?.id
      ? `/student/user-profile/${resource.author.id}`
      : `/student/user-profile/${encodeURIComponent(
          author.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        )}`,
    authorVerified: resource.author?.id
      ? verifiedUserIds.has(resource.author.id)
      : false,
    badge: resource.type ? formatResourceType(resource.type) : "Post",
    bookmarkedAt: formatRelativeTime(bookmarkedAt),
    category,
    comments: formatCompactNumber(resource.commentCount),
    description:
      resource.description ??
      `A ${resource.type ? formatResourceType(resource.type).toLowerCase() : "post"} resource for ${category}.`,
    fileSize: formatFileSize(firstFile?.sizeBytes),
    href: `/student/post/${resource.id}`,
    likes: formatCompactNumber(resource.reactionCount),
    pages: formatPages(firstFile?.pageCount),
    previewBody: getPreviewBody(resource),
    previewHref: `/student/home?document=${resource.id}`,
    previewTitle: firstFile?.label || firstFile?.fileName || resource.title,
    reposts: formatCompactNumber(resource.repostCount),
    timeAgo: formatRelativeTime(bookmarkedAt),
    title: resource.title,
    universityId: resource.universityId,
    universityName: resource.university.shortName ?? resource.university.name,
    views: formatCompactNumber(resource.viewCount || resource._count.views),
  };
}

export async function getStudentBookmarksPageData({
  cursor,
  limit = DEFAULT_BOOKMARKS_PAGE_SIZE,
}: {
  cursor?: string | null;
  limit?: number;
} = {}): Promise<StudentBookmarksPageData> {
  const user = await requireStudentUser();
  const pageSize = Math.min(Math.max(limit, 1), MAX_BOOKMARKS_PAGE_SIZE);
  const postBookmarkDelegate = (
    prisma as typeof prisma & {
      postBookmark?: typeof prisma.postBookmark;
    }
  ).postBookmark;

  if (!postBookmarkDelegate) {
    console.warn("[student-bookmarks] postBookmark delegate unavailable");

    return {
      items: [],
      nextCursor: null,
      totalBookmarks: 0,
      viewerImageUrl: user.imageUrl,
      viewerInitials: getInitials(getUserName(user)),
      viewerUserId: user.id,
    };
  }

  const studentProfileId = user.studentProfile?.id;
  const enrollments = studentProfileId
    ? await prisma.courseEnrollment.findMany({
        where: {
          studentProfileId,
          status: EnrollmentStatus.ACTIVE,
        },
        select: { courseId: true },
      })
    : [];
  const courseIds = enrollments.map((enrollment) => enrollment.courseId);

  const bookmarkWhere: Prisma.PostBookmarkWhereInput = {
    userId: user.id,
    resource: {
      deletedAt: null,
      status: ResourceStatus.APPROVED,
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
  };

  const [bookmarks, totalBookmarks] = await Promise.all([
    postBookmarkDelegate.findMany({
      where: bookmarkWhere,
      include: {
        resource: {
          include: bookmarkResourceInclude,
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: pageSize + 1,
    }),
    postBookmarkDelegate.count({ where: bookmarkWhere }),
  ]);
  const pageBookmarks = bookmarks.slice(0, pageSize);
  const authorIds = pageBookmarks
    .map((bookmark) => bookmark.resource.author?.id)
    .filter(Boolean) as string[];
  const [profileImageUrls, verifiedUserIds] = await Promise.all([
    getLatestProfileImageUrls(authorIds),
    getApprovedVerificationUserIds(authorIds),
  ]);

  return {
    items: pageBookmarks.map((bookmark) =>
      mapBookmarkedPost({
        bookmarkedAt: bookmark.createdAt,
        profileImageUrls,
        resource: bookmark.resource,
        verifiedUserIds,
      }),
    ),
    nextCursor:
      bookmarks.length > pageSize ? pageBookmarks.at(-1)?.id ?? null : null,
    totalBookmarks,
    viewerImageUrl: user.imageUrl,
    viewerInitials: getInitials(getUserName(user)),
    viewerUserId: user.id,
  };
}
