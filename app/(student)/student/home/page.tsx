import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

import {
  StudentDashboardFeedClient,
  type StudentDashboardFeedItem,
} from "./student-dashboard-feed-client";

export const dynamic = "force-dynamic";

const feedTones: StudentDashboardFeedItem["departmentTone"][] = [
  "violet",
  "emerald",
  "amber",
  "rose",
  "blue",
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

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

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

  if (parts.length === 0) {
    return "ST";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 3).toUpperCase();
  }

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
  if (authorId) {
    return `/student/user-profile/${authorId}`;
  }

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
  if (author?.username) {
    return `@${author.username}`;
  }

  const emailHandle = author?.email.split("@")[0];

  return emailHandle ? `@${emailHandle}` : "@studora";
}

function getPreviewBody(description: string | null, tags: string[]) {
  if (description?.trim()) {
    return description;
  }

  if (tags.length > 0) {
    return `Includes ${tags.slice(0, 4).join(", ")} for quick revision.`;
  }

  return "Open this resource to preview its files, save it, or download it for study.";
}

async function getStudentHomeFeedData() {
  const user = await requireStudentUser();
  const studentProfileId = user.studentProfile?.id;
  const departmentId = user.studentProfile?.departmentId;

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
  const now = new Date();

  const baseWhere = {
    deletedAt: null,
    status: ResourceStatus.APPROVED,
    OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
  };

  const include = {
    author: {
      select: {
        email: true,
        firstName: true,
        id: true,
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
    _count: {
      select: {
        bookmarks: true,
        downloads: true,
        views: true,
      },
    },
  };

  const [forYouResources, universityResources] = await Promise.all([
    prisma.resource.findMany({
      where: {
        ...baseWhere,
        AND: [
          {
            OR: [
              ...(departmentId
                ? [
                    {
                      visibility: {
                        in: [
                          ResourceVisibility.PUBLIC,
                          ResourceVisibility.STUDENTS_ONLY,
                          ResourceVisibility.COURSE_ONLY,
                        ],
                      },
                      course: {
                        departmentId,
                        isActive: true,
                        deletedAt: null,
                      },
                    },
                  ]
                : []),
              ...(courseIds.length > 0
                ? [
                    {
                      visibility: {
                        in: [
                          ResourceVisibility.PUBLIC,
                          ResourceVisibility.STUDENTS_ONLY,
                          ResourceVisibility.COURSE_ONLY,
                        ],
                      },
                      courseId: { in: courseIds },
                    },
                  ]
                : []),
            ],
          },
        ],
      },
      include,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 20,
    }),
    prisma.resource.findMany({
      where: {
        ...baseWhere,
        AND: [
          {
            OR: [
              {
                visibility: {
                  in: [
                    ResourceVisibility.PUBLIC,
                    ResourceVisibility.STUDENTS_ONLY,
                  ],
                },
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
        ],
      },
      include,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 20,
    }),
  ]);

  const mapResources = (
    resources: typeof forYouResources,
  ): StudentDashboardFeedItem[] =>
    resources.map((resource, index): StudentDashboardFeedItem => {
      const authorName =
        resource.author || !resource.sourceName
          ? getAuthorName(resource.author)
          : resource.sourceName;
      const authorHandle = resource.author
        ? getAuthorHandle(resource.author)
        : "@studora";
      const firstFile = resource.files[0];
      const courseCode = resource.course?.code ?? formatResourceType(resource.type);
      const courseTitle = resource.course?.title ?? formatResourceType(resource.type);
      const levelLabel =
        resource.course?.level?.code ?? resource.course?.level?.name ?? "General";

      return {
        author: authorName,
        authorHandle,
        authorProfileHref: getAuthorProfileHref({
          authorId: resource.author?.id ?? null,
          departmentCode: resource.course?.department?.code,
          fallback: authorName,
        }),
        badge: formatResourceType(resource.type),
        category: courseCode,
        code: courseTitle,
        comments: "0",
        departmentInitials: getInitials(authorName),
        departmentTone: feedTones[index % feedTones.length],
        description:
          resource.description ??
          `A ${formatResourceType(resource.type).toLowerCase()} resource for ${courseCode}.`,
        fileSize: formatFileSize(firstFile?.sizeBytes),
        href: `/student/post/${resource.id}`,
        likes: formatCompactNumber(
          resource.bookmarkCount || resource._count.bookmarks,
        ),
        meta: levelLabel,
        pages: formatPages(firstFile?.pageCount),
        previewHref: `/student/resource/${resource.id}`,
        previewBody: getPreviewBody(resource.description, resource.tags),
        previewTitle: firstFile?.label || firstFile?.fileName || resource.title,
        reposts: formatCompactNumber(
          resource.downloadCount || resource._count.downloads,
        ),
        time: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
        title: resource.title,
        views: formatCompactNumber(resource.viewCount || resource._count.views),
      };
    });

  return {
    feedItems: mapResources(forYouResources),
    universityFeedItems: mapResources(universityResources),
  };
}

export default async function HomePage() {
  const { feedItems, universityFeedItems } = await getStudentHomeFeedData();

  return (
    <StudentDashboardFeedClient
      feedItems={feedItems}
      universityFeedItems={universityFeedItems}
    />
  );
}
