import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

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

function getRegisteredUniversityName(user: Awaited<ReturnType<typeof requireStudentUser>>) {
  return (
    getStringField(user.studentProfile?.privateMetadata, [
      "university",
      "institution",
      "school",
      "universityName",
      "institutionName",
    ]) ??
    getStringField(user.metadata, [
      "university",
      "institution",
      "school",
      "universityName",
      "institutionName",
    ]) ??
    "University of Lagos"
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
  id: string;
  author: string;
  handle: string;
  avatarInitials: string;
  body: string;
  likes: string;
  time: string;
};

export type StudentPostComment = StudentPostReply & {
  replies: StudentPostReply[];
};

export type StudentPost = {
  id: string;
  author: string;
  authorProfileHref: string;
  avatarInitials: string;
  badge: string;
  category: string;
  comments: string;
  courseTitle: string;
  description: string;
  fileName: string;
  fileSize: string;
  fileType: string;
  handle: string;
  likes: string;
  pages: string;
  postedAt: string;
  previewHref: string;
  reposts: string;
  tags: string[];
  timestamp: string;
  title: string;
  universityName: string;
  views: string;
  commentsList: StudentPostComment[];
};

function makeComments(resourceTitle: string, author: string): StudentPostComment[] {
  return [
    {
      id: "helpful-context",
      author: "Tobi Lawrence",
      handle: "@tobilaw",
      avatarInitials: "TL",
      body: "This is exactly what I needed. The structure makes revision easier.",
      likes: "24",
      time: "2d",
      replies: [
        {
          id: "author-reply",
          author,
          handle: "@studora",
          avatarInitials: getInitials(author),
          body: "You are welcome. Check the preview first, then save it if it fits your plan.",
          likes: "5",
          time: "2d",
        },
      ],
    },
    {
      id: "question-pages",
      author: "Amara Okeke",
      handle: "@amara_o",
      avatarInitials: "AO",
      body: `Has anyone used ${resourceTitle} for quick topic review before exams?`,
      likes: "11",
      time: "1d",
      replies: [],
    },
  ];
}

export async function getStudentPost(postId: string): Promise<StudentPost | null> {
  const user = await requireStudentUser();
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
      pastQuestion: {
        select: {
          institution: true,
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
    },
  });

  if (!resource) {
    return null;
  }

  const firstFile = resource.files[0];
  const author =
    resource.course?.department?.name
      ? `${resource.course.department.name} Dept.`
      : [resource.author?.firstName, resource.author?.lastName]
          .filter(Boolean)
          .join(" ") ||
        resource.sourceName ||
        resource.author?.email ||
        "Studora Library";
  const postedDate = resource.publishedAt ?? resource.createdAt;
  const fileName = firstFile?.label || firstFile?.fileName || resource.title;
  const commentsList = makeComments(resource.title, author);
  const commentsCount = commentsList.reduce(
    (count, comment) => count + 1 + comment.replies.length,
    0,
  );
  const courseCode = resource.course?.code ?? formatResourceType(resource.type);
  const level = resource.course?.level?.code ?? resource.course?.level?.name;
  const universityName =
    resource.pastQuestion?.institution ||
    resource.sourceName ||
    getRegisteredUniversityName(user);

  return {
    id: resource.id,
    author,
    authorProfileHref: getAuthorProfileHref({
      authorId: resource.author?.id ?? null,
      departmentCode: resource.course?.department?.code,
      fallback: author,
    }),
    avatarInitials: resource.course?.department?.code
      ? getInitials(resource.course.department.code)
      : getInitials(author),
    badge: formatResourceType(resource.type),
    category: courseCode,
    comments: formatCompactNumber(commentsCount),
    courseTitle: resource.course?.title ?? formatResourceType(resource.type),
    description:
      resource.description ??
      `A ${formatResourceType(resource.type).toLowerCase()} resource for ${courseCode}.`,
    fileName,
    fileSize: formatFileSize(firstFile?.sizeBytes),
    fileType: firstFile?.mimeType?.includes("pdf")
      ? "PDF"
      : firstFile?.fileName?.split(".").pop()?.toUpperCase() || "FILE",
    handle: resource.author?.username ? `@${resource.author.username}` : "@studora",
    likes: formatCompactNumber(resource.bookmarkCount || resource._count.bookmarks),
    pages: formatPages(firstFile?.pageCount),
    postedAt: formatRelativeTime(postedDate),
    previewHref: `/student/resource/${resource.id}`,
    reposts: formatCompactNumber(resource.downloadCount || resource._count.downloads),
    tags: [courseCode, resource.course?.title, level, ...resource.tags]
      .filter((tag): tag is string => Boolean(tag))
      .slice(0, 5),
    timestamp: formatDateTime(postedDate),
    title: resource.title,
    universityName,
    views: formatCompactNumber(resource.viewCount || resource._count.views),
    commentsList,
  };
}
