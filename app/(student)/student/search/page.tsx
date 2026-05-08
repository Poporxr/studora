import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { unstable_cache } from "next/cache";

import { StudentSearchClient } from "../_components/student-search-client";
import type { StudentSearchPageData } from "../_components/student-search-types";

export const revalidate = 300;

function getSearchParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function formatResourceType(type: ResourceType) {
  const labels: Record<ResourceType, string> = {
    [ResourceType.LECTURE_NOTE]: "Lecture Notes",
    [ResourceType.STUDENT_NOTE]: "Student Notes",
    [ResourceType.PAST_QUESTION]: "Past Questions",
    [ResourceType.PAST_QUESTION_SOLUTION]: "Past Questions",
    [ResourceType.SLIDE]: "Slides",
    [ResourceType.CODE_TEMPLATE]: "Code Template",
    [ResourceType.CHEAT_SHEET]: "Cheat Sheet",
    [ResourceType.TEXTBOOK]: "Textbook",
    [ResourceType.HANDOUT]: "Handout",
    [ResourceType.LAB_MANUAL]: "Lab Manual",
    [ResourceType.ASSIGNMENT]: "Assignment",
    [ResourceType.ASSIGNMENT_SOLUTION]: "Assignment Solution",
    [ResourceType.OTHER]: "Resource",
  };

  return labels[type];
}

function formatCompactNumber(value: number) {
  if (value < 1000) {
    return value.toLocaleString();
  }

  const units = [
    { value: 1_000_000, suffix: "M" },
    { value: 1_000, suffix: "K" },
  ];
  const unit = units.find((item) => value >= item.value);

  if (!unit) {
    return value.toLocaleString();
  }

  const compactValue = value / unit.value;
  const formatted =
    compactValue >= 10 || Number.isInteger(compactValue)
      ? compactValue.toFixed(0)
      : compactValue.toFixed(1);

  return `${formatted.replace(/\.0$/, "")}${unit.suffix}`;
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

function formatRelativeTime(date: Date) {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d`;
  }

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function normalizeCourseCode(code: string) {
  return code.replace(/[^a-zA-Z0-9]/g, "");
}

function authorName(author?: {
  firstName: string | null;
  lastName: string | null;
  email: string;
} | null) {
  return (
    [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
    author?.email ||
    "Studora Library"
  );
}

function authorHandle(name: string) {
  return `@${name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 18) || "studora"}`;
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

const getCachedStudentSearchData = unstable_cache(
  async ({
    courseIds,
    departmentId,
  }: {
    courseIds: string[];
    departmentId?: string | null;
  }): Promise<StudentSearchPageData> => {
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
    };

    const [resources, courses] = await Promise.all([
      prisma.resource.findMany({
        where: {
          ...visibleResourceWhere,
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
        include: {
          author: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          course: {
            select: {
              code: true,
              title: true,
              department: { select: { name: true } },
              level: { select: { name: true } },
            },
          },
          files: {
            orderBy: { sortOrder: "asc" },
            take: 1,
          },
        },
        orderBy: [
          { viewCount: "desc" },
          { downloadCount: "desc" },
          { publishedAt: "desc" },
        ],
        take: 30,
      }),
      prisma.course.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          ...(departmentId ? { departmentId } : {}),
        },
        include: {
          department: { select: { name: true } },
          level: { select: { name: true } },
          _count: { select: { resources: true, enrollments: true } },
        },
        orderBy: [{ code: "asc" }],
        take: 24,
      }),
    ]);

    const peopleMap = new Map<
      string,
      {
        id: string;
        name: string;
        handle: string;
        role: string;
        meta: string;
        avatar: string;
      }
    >();

    const resourceResults = resources.map((resource) => {
      const file = resource.files[0];
      const name =
        authorName(resource.author) || resource.sourceName || "Studora Library";
      const initials = name
        .split(" ")
        .map((part) => part[0] ?? "")
        .join("")
        .slice(0, 2)
        .toUpperCase();

      if (resource.authorId && !peopleMap.has(resource.authorId)) {
        peopleMap.set(resource.authorId, {
          id: resource.authorId,
          name,
          handle: authorHandle(name),
          role: resource.course?.department?.name ?? "Contributor",
          meta: `${formatCompactNumber(resource.downloadCount)} downloads`,
          avatar: initials || "ST",
        });
      }

      return {
        id: resource.id,
        href: `/student/resource/${resource.id}`,
        title: file?.fileName ?? resource.title,
        description:
          resource.description ??
          `Study material for ${resource.course?.code ?? "your courses"}.`,
        type: formatResourceType(resource.type),
        fileType: getFileType(file?.fileName, file?.mimeType),
        size: formatFileSize(file?.sizeBytes),
        pages: file?.pageCount ? `${file.pageCount} pages` : undefined,
        courseCode: resource.course?.code,
        courseTitle: resource.course?.title,
        department: resource.course?.department?.name ?? "Course Library",
        author: name,
        handle: authorHandle(name),
        uploadedAt: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
        views: formatCompactNumber(resource.viewCount),
        downloads: formatCompactNumber(resource.downloadCount),
        bookmarks: formatCompactNumber(resource.bookmarkCount),
        tags: [
          resource.course?.code,
          formatResourceType(resource.type),
          resource.course?.level?.name,
          ...resource.tags,
        ].filter(Boolean) as string[],
      };
    });

    const courseResults = courses.map((course) => ({
      id: course.id,
      href: `/student/courses/${normalizeCourseCode(course.code)}`,
      code: course.code,
      title: course.title,
      department: course.department?.name ?? "Department",
      level: course.level?.name,
      resources: course._count.resources,
      active: course._count.enrollments,
    }));

    return {
      resources: resourceResults,
      courses: courseResults,
      people: Array.from(peopleMap.values()).slice(0, 12),
      trending: [
        { label: "CSC 203", count: "2.4K searches" },
        { label: "MTH 201", count: "1.8K searches" },
        { label: "Past Questions", count: "1.6K searches" },
        { label: "Data Structures", count: "1.2K searches" },
      ],
      fallbackRecentSearches: [
        "CSC 203 notes",
        "MTH 201 past questions",
        "thermodynamics slides",
        "data structures cheat sheet",
      ],
    };
  },
  ["student-search-data"],
  { revalidate: 300, tags: ["student-search", "student-resources", "student-courses"] },
);

async function getStudentSearchData(): Promise<StudentSearchPageData> {
  const user = await requireStudentUser();
  const studentProfile = user.studentProfile;
  const enrollments = studentProfile?.id
    ? await prisma.courseEnrollment.findMany({
        where: {
          studentProfileId: studentProfile.id,
          status: EnrollmentStatus.ACTIVE,
        },
        select: { courseId: true },
      })
    : [];

  return getCachedStudentSearchData({
    courseIds: enrollments.map((enrollment) => enrollment.courseId),
    departmentId: studentProfile?.departmentId,
  });
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; tab?: string | string[] }>;
}) {
  const [data, query] = await Promise.all([getStudentSearchData(), searchParams]);

  return (
    <StudentSearchClient
      data={data}
      initialQuery={getSearchParamValue(query.q) ?? ""}
      initialTab={getSearchParamValue(query.tab) ?? "top"}
    />
  );
}
