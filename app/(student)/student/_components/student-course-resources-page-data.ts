import {
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { studentResourceFileProxyUrl } from "@/lib/student-resource-access";
import { unstable_cache } from "next/cache";
import { normalizeCourseCode } from "./student-course-data";
import type {
  StudentCourseLibraryResource,
  StudentCourseResourceType,
} from "./student-course-resources-data";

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

function formatCount(value: number, singular: string, plural = `${singular}s`) {
  return `${value.toLocaleString()} ${value === 1 ? singular : plural}`;
}

export type StudentCourseResourcesPageData = {
  code: string;
  title: string;
  resources: StudentCourseLibraryResource[];
};

const getCachedStudentCourseResourcesPageData = unstable_cache(
  async ({
    courseCode,
    departmentId,
    userId,
  }: {
    courseCode: string;
    departmentId: string;
    userId: string;
  }): Promise<StudentCourseResourcesPageData | null> => {
    const normalizedCourseCode = normalizeCourseCode(courseCode);
    const course = await prisma.course.findFirst({
    where: {
      departmentId,
      isActive: true,
      deletedAt: null,
      code: {
        equals: normalizedCourseCode,
        mode: "insensitive",
      },
    },
    include: {
      resources: {
        where: {
          deletedAt: null,
          status: ResourceStatus.APPROVED,
          visibility: {
            in: [
              ResourceVisibility.PUBLIC,
              ResourceVisibility.STUDENTS_ONLY,
              ResourceVisibility.COURSE_ONLY,
            ],
          },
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
          bookmarks: {
            where: { userId },
            select: { id: true },
            take: 1,
          },
        },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      },
    },
  });

    if (!course) {
      return null;
    }

    return {
      code: course.code,
      title: course.title,
      resources: course.resources.map((resource) => {
      const authorName =
        [resource.author?.firstName, resource.author?.lastName]
          .filter(Boolean)
          .join(" ") ||
        resource.author?.email ||
        resource.sourceName ||
        "Studora Library";
      const primaryFile = resource.files[0];

      return {
        id: resource.id,
        title: primaryFile?.fileName ?? resource.title,
        type: resource.type ? formatResourceType(resource.type) : "Post",
        author: authorName,
        uploadedAt: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
        downloads: formatCount(resource.downloadCount, "Download"),
        size: formatFileSize(primaryFile?.sizeBytes),
        verified: Boolean(resource.verifiedAt),
        isBookmarked: resource.bookmarks.length > 0,
        fileUrl: primaryFile
          ? studentResourceFileProxyUrl(resource.id)
          : (resource.sourceUrl ?? undefined),
        downloadUrl:
          primaryFile || resource.sourceUrl
            ? studentResourceFileProxyUrl(resource.id, true)
            : undefined,
      };
    }),
    };
  },
  ["student-course-resources-page"],
  { revalidate: 300, tags: ["student-courses", "student-resources"] },
);

export async function getStudentCourseResourcesPageData(
  courseCode: string,
): Promise<StudentCourseResourcesPageData | null> {
  const user = await requireStudentUser();

  if (!user.studentProfile?.departmentId) {
    return null;
  }

  return getCachedStudentCourseResourcesPageData({
    courseCode,
    departmentId: user.studentProfile.departmentId,
    userId: user.id,
  });
}
