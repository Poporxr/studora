import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { studentResourceFileProxyUrl } from "@/lib/student-resource-access";
import { unstable_cache } from "next/cache";
import {
  normalizeCourseCode,
  type StudentCourseDetail,
} from "./student-course-data";

function formatResourceType(type: string) {
  return type
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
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

function getSemesterLabel(semester: number | null) {
  if (semester === 1) {
    return "1st";
  }

  if (semester === 2) {
    return "2nd";
  }

  return "N/A";
}

type GetStudentCourseDetailOptions = {
  bookmarkTake?: number;
  resourceTake?: number;
};

const getCachedStudentCourseDetail = unstable_cache(
  async ({
    bookmarkTake,
    courseCode,
    departmentId,
    resourceTake,
    userId,
  }: {
    bookmarkTake: number;
    courseCode: string;
    departmentId: string;
    resourceTake: number;
    userId: string;
  }): Promise<StudentCourseDetail | null> => {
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
      department: {
        select: {
          name: true,
        },
      },
      faculty: {
        select: {
          name: true,
        },
      },
      level: {
        select: {
          name: true,
        },
      },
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
          _count: {
            select: {
              downloads: true,
              bookmarks: true,
              views: true,
            },
          },
        },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: resourceTake,
      },
      _count: {
        select: {
          enrollments: {
            where: {
              status: EnrollmentStatus.ACTIVE,
            },
          },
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
          },
        },
      },
    },
  });

    if (!course) {
      return null;
    }

    const bookmarks = await prisma.resourceBookmark.findMany({
      where: {
        userId,
        resource: {
          courseId: course.id,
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
      },
      include: {
        resource: {
          select: {
            title: true,
            description: true,
            type: true,
            sourceName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: bookmarkTake,
    });

  const filters = Array.from(
    new Set(course.resources.slice(0, 3).map((resource) => resource.type ? formatResourceType(resource.type) : "Post")),
  );

  return {
    code: course.code,
    level: (course.level?.name ?? "Unassigned Level").toUpperCase(),
    title: course.title,
    lecturer: course.department?.name ?? course.faculty?.name ?? "Course Library",
    students: formatCount(course._count.enrollments, "Student"),
    semester: getSemesterLabel(course.semester),
    filters: filters.length > 0 ? filters : ["Resources"],
    notesFound: formatCount(course._count.resources, "Resource"),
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
        label: resource.type ? formatResourceType(resource.type) : "Post",
        title: primaryFile?.fileName ?? resource.title,
        description: resource.description ?? undefined,
        author: authorName,
        addedAt: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
        downloads: formatCount(resource._count.downloads, "Download"),
        downloadCount: resource._count.downloads,
        viewCount: resource._count.views,
        bookmarkCount: resource._count.bookmarks,
        size: formatFileSize(primaryFile?.sizeBytes),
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
    bookmarks: bookmarks.map((bookmark) => ({
      id: bookmark.id,
      label: bookmark.resource.type ? formatResourceType(bookmark.resource.type) : "Post",
      title: bookmark.resource.title,
      source: bookmark.resource.sourceName ?? "Course resource",
      savedAt: `Saved ${formatRelativeTime(bookmark.createdAt)}`,
      detail: bookmark.note ?? bookmark.resource.description ?? "Bookmarked for quick revision.",
      href: `/student/resource/${bookmark.resourceId}`,
    })),
  };
  },
  ["student-course-detail"],
  { revalidate: 300, tags: ["student-courses", "student-resources"] },
);

export async function getStudentCourseDetail(
  courseCode: string,
  { bookmarkTake = 4, resourceTake = 6 }: GetStudentCourseDetailOptions = {},
): Promise<StudentCourseDetail | null> {
  const user = await requireStudentUser();

  if (!user.studentProfile?.departmentId) {
    return null;
  }

  return getCachedStudentCourseDetail({
    bookmarkTake,
    courseCode,
    departmentId: user.studentProfile.departmentId,
    resourceTake,
    userId: user.id,
  });
}
