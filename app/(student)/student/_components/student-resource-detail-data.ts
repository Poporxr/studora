import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { cachedJson } from "@/lib/redis";
import { studentResourceFileProxyUrl } from "@/lib/student-resource-access";
import { unstable_cache } from "next/cache";

import type { StudentCourseResourceType } from "./student-course-resources-data";

function formatResourceType(type: ResourceType): StudentCourseResourceType {
  const labels: Record<ResourceType, StudentCourseResourceType> = {
    [ResourceType.LECTURE_NOTE]: "Lecturer Notes",
    [ResourceType.STUDENT_NOTE]: "Student Notes",
    [ResourceType.PAST_QUESTION]: "Past Questions",
    [ResourceType.PAST_QUESTION_SOLUTION]: "Past Questions",
    [ResourceType.SLIDE]: "Slides",
    [ResourceType.CODE_TEMPLATE]: "Code Template",
    [ResourceType.CHEAT_SHEET]: "Cheat Sheet",
    [ResourceType.TEXTBOOK]: "PDFs",
    [ResourceType.HANDOUT]: "PDFs",
    [ResourceType.LAB_MANUAL]: "PDFs",
    [ResourceType.ASSIGNMENT]: "PDFs",
    [ResourceType.ASSIGNMENT_SOLUTION]: "PDFs",
    [ResourceType.OTHER]: "PDFs",
  };

  return labels[type];
}

function formatRelativeTime(date: Date) {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return days === 1 ? "Yesterday" : `${days} days ago`;
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatFileSize(sizeBytes: number | null | undefined) {
  if (!sizeBytes) {
    return "File size N/A";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = sizeBytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatCompactNumber(value: number) {
  if (value < 1000) {
    return value.toLocaleString();
  }

  const units = [
    { value: 1_000_000_000, suffix: "b" },
    { value: 1_000_000, suffix: "m" },
    { value: 1_000, suffix: "k" },
  ];
  const unit = units.find((item) => value >= item.value);

  if (!unit) {
    return value.toLocaleString();
  }

  const compactValue = value / unit.value;
  const formatted =
    compactValue >= 100 || Number.isInteger(compactValue)
      ? compactValue.toFixed(0)
      : compactValue.toFixed(1);

  return `${formatted.replace(/\.0$/, "")}${unit.suffix}`;
}

function formatCount(value: number, singular: string, plural = `${singular}s`) {
  return `${formatCompactNumber(value)} ${value === 1 ? singular : plural}`;
}

function getFileType(fileName?: string | null, mimeType?: string | null) {
  const extension = fileName?.split(".").pop()?.toUpperCase();

  if (extension && extension.length <= 5) {
    return extension;
  }

  if (mimeType?.includes("pdf")) {
    return "PDF";
  }

  return "FILE";
}

function maskAvatarUrl(value: string | null | undefined) {
  if (!value) return null;
  if (value.startsWith("/api/student/profile-image")) return "profile-image-proxy";

  try {
    return `external:${new URL(value).hostname}`;
  } catch {
    return "relative-or-invalid";
  }
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export type StudentResourceDetailRelated = {
  id: string;
  title: string;
  author: string;
  size: string;
  category: StudentCourseResourceType;
  fileType: string;
  fileUrl?: string;
  downloadUrl?: string;
};

export type StudentResourceDetail = {
  id: string;
  title: string;
  description: string;
  category: StudentCourseResourceType;
  authorId: string | null;
  author: string;
  authorImageUrl: string | null;
  authorProfileHref?: string;
  uploadedAt: string;
  uploadedDate: string;
  downloads: string;
  views: string;
  fileType: string;
  fileSize: string;
  fileUrl?: string;
  downloadUrl?: string;
  course: string;
  courseCode?: string;
  courseHref?: string;
  tags: string[];
  isBookmarked: boolean;
  likes: string;
  verified: boolean;
  viewerUserId: string;
  relatedResources: StudentResourceDetailRelated[];
};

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

const getCachedStudentResourceDetail = unstable_cache(
  async ({
    courseIds,
    resourceId,
    userId,
  }: {
    courseIds: string[];
    resourceId: string;
    userId: string;
  }): Promise<StudentResourceDetail | null> => {
    const resource = await prisma.resource.findFirst({
      where: {
        ...visibleResourceWhere,
        OR: [
          ...(isUuid(resourceId) ? [{ id: resourceId }] : []),
          { slug: resourceId },
        ],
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
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            imageUrl: true,
          },
        },
        course: {
          select: {
            id: true,
            code: true,
            title: true,
          },
        },
        files: {
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
        bookmarks: {
          where: { userId },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!resource) {
      return null;
    }

    const primaryFile = resource.files[0];
    const profileImageUrls = await getLatestProfileImageUrls(
      resource.author?.id ? [resource.author.id] : [],
    );
    const authorName =
      [resource.author?.firstName, resource.author?.lastName]
        .filter(Boolean)
        .join(" ") ||
      resource.author?.email ||
      resource.sourceName ||
      "Studora Library";

    const relatedResources = resource.courseId
      ? await prisma.resource.findMany({
          where: {
            ...visibleResourceWhere,
            id: { not: resource.id },
            courseId: resource.courseId,
            OR: [
              { visibility: ResourceVisibility.PUBLIC },
              { visibility: ResourceVisibility.STUDENTS_ONLY },
              ...(courseIds.includes(resource.courseId)
                ? [{ visibility: ResourceVisibility.COURSE_ONLY }]
                : []),
            ],
          },
          include: {
            author: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            files: {
              orderBy: { sortOrder: "asc" },
              take: 1,
            },
          },
          orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
          take: 3,
        })
      : [];

    const authorImageUrl = getResolvedProfileImageUrl({
      fallbackUrl: resource.author?.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: resource.author?.id,
    });

    return {
      id: resource.id,
      title: primaryFile?.fileName ?? resource.title,
      description:
        resource.description ??
        "A course resource from the Studora library, ready for preview, download, and later revision.",
      category: formatResourceType(resource.type),
      authorId: resource.author?.id ?? null,
      author: authorName,
      authorImageUrl,
      authorProfileHref: resource.author?.id
        ? `/student/user-profile/${resource.author.id}`
        : undefined,
      uploadedAt: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
      uploadedDate: formatDate(resource.publishedAt ?? resource.createdAt),
      downloads: formatCount(resource.downloadCount, "Download"),
      views: formatCount(resource.viewCount, "View"),
      fileType: getFileType(primaryFile?.fileName, primaryFile?.mimeType),
      fileSize: formatFileSize(primaryFile?.sizeBytes),
      fileUrl: primaryFile
        ? studentResourceFileProxyUrl(resource.id)
        : (resource.sourceUrl ?? undefined),
      downloadUrl:
        primaryFile || resource.sourceUrl
          ? studentResourceFileProxyUrl(resource.id, true)
          : undefined,
      course: resource.course
        ? `${resource.course.code} - ${resource.course.title}`
        : "Course Library",
      courseCode: resource.course?.code,
      courseHref: resource.course
        ? `/student/courses/${resource.course.code.replace(/[^a-zA-Z0-9]/g, "")}`
        : undefined,
      tags: resource.tags.slice(0, 5),
      isBookmarked: resource.bookmarks.length > 0,
      likes: formatCompactNumber(resource.reactionCount),
      verified: Boolean(resource.verifiedAt),
      viewerUserId: userId,
      relatedResources: relatedResources.map((relatedResource) => {
        const relatedFile = relatedResource.files[0];
        const relatedAuthor =
          [relatedResource.author?.firstName, relatedResource.author?.lastName]
            .filter(Boolean)
            .join(" ") ||
          relatedResource.author?.email ||
          relatedResource.sourceName ||
          "Studora Library";

        return {
          id: relatedResource.id,
          title: relatedFile?.fileName ?? relatedResource.title,
          author: relatedAuthor,
          size: formatFileSize(relatedFile?.sizeBytes),
          category: formatResourceType(relatedResource.type),
          fileType: getFileType(relatedFile?.fileName, relatedFile?.mimeType),
          fileUrl: relatedFile
            ? studentResourceFileProxyUrl(relatedResource.id)
            : (relatedResource.sourceUrl ?? undefined),
          downloadUrl:
            relatedFile || relatedResource.sourceUrl
              ? studentResourceFileProxyUrl(relatedResource.id, true)
              : undefined,
        };
      }),
    };
  },
  ["student-resource-detail-v2"],
  { revalidate: 300, tags: ["student-resources"] },
);

export async function getStudentResourceDetail(
  resourceId: string,
): Promise<StudentResourceDetail | null> {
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

  const resource = await cachedJson({
    key: [
      user.id,
      resourceId,
      courseIds.length ? courseIds.sort().join(",") : "no-courses",
      "author-avatar-v2",
    ].join(":"),
    scope: "student-resource",
    ttlSeconds: 180,
    getFresh: () =>
      getCachedStudentResourceDetail({
        courseIds,
        resourceId,
        userId: user.id,
      }),
  });

  if (resource) {
    console.info("[student-resource-avatar]", {
      viewerId: user.id,
      resourceId: resource.id,
      uploaderId: resource.authorId,
      uploaderImage: maskAvatarUrl(resource.authorImageUrl),
      finalAvatarImage: maskAvatarUrl(resource.authorImageUrl),
    });
  }

  return resource;
}
