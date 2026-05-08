import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import type { StudentCourseSummary } from "../_components/student-course-data";
import { StudentCoursesClient } from "../_components/student-courses-client";

export const revalidate = 300;

type StudentCourseLevel = {
  code: string;
  label: string;
  count: number;
};

function getSearchParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeLevelCode(value: string | null | undefined) {
  return value?.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() ?? null;
}

function formatSemester(value: number | null | undefined) {
  if (!value) {
    return "Current Semester";
  }

  const suffix =
    value === 1 ? "st" : value === 2 ? "nd" : value === 3 ? "rd" : "th";

  return `${value}${suffix} Semester`;
}

function formatRelativeCompactTime(date: Date) {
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
    month: "short",
    day: "numeric",
  });
}

function getInitials(
  firstName?: string | null,
  lastName?: string | null,
  email?: string | null,
) {
  const name = [firstName, lastName].filter(Boolean).join(" ") || email || "";

  return (
    name
      .split(" ")
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ST"
  );
}

const getCachedDepartmentCourseLevels = unstable_cache(
  async (departmentId: string): Promise<StudentCourseLevel[]> => {
    const courses = await prisma.course.findMany({
      where: {
        departmentId,
        isActive: true,
        deletedAt: null,
        levelId: { not: null },
      },
      select: {
        level: {
          select: {
            code: true,
            name: true,
            rank: true,
          },
        },
      },
    });
    const levelsByCode = new Map<
      string,
      { code: string; label: string; rank: number; count: number }
    >();

    for (const course of courses) {
      if (!course.level) {
        continue;
      }

      const level = levelsByCode.get(course.level.code);
      if (level) {
        level.count += 1;
      } else {
        levelsByCode.set(course.level.code, {
          code: course.level.code,
          label: course.level.name.toUpperCase(),
          rank: course.level.rank,
          count: 1,
        });
      }
    }

    return Array.from(levelsByCode.values())
      .sort((first, second) => first.rank - second.rank)
      .map(({ code, label, count }) => ({ code, label, count }));
  },
  ["student-course-levels"],
  { revalidate: 300, tags: ["student-courses"] },
);

const getCachedStudentCoursesForLevel = unstable_cache(
  async (
    departmentId: string,
    studentProfileId: string,
    levelCode: string,
  ): Promise<StudentCourseSummary[]> => {
    const courses = await prisma.course.findMany({
      where: {
        departmentId,
        isActive: true,
        deletedAt: null,
        level: {
          code: levelCode,
        },
      },
      include: {
        department: {
          select: {
            name: true,
          },
        },
        level: {
          select: {
            name: true,
            rank: true,
          },
        },
        enrollments: {
          where: {
            studentProfileId,
            status: EnrollmentStatus.ACTIVE,
          },
          select: {
            progressPercent: true,
          },
          take: 1,
        },
      },
      orderBy: [
        { level: { rank: "asc" } },
        { code: "asc" },
      ],
    });

    const courseIds = courses.map((course) => course.id);
    const [resourceCounts, activeEnrollmentCounts, courseResources] =
      courseIds.length > 0
        ? await Promise.all([
            prisma.resource.groupBy({
              by: ["courseId"],
              where: {
                courseId: { in: courseIds },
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
              _count: { _all: true },
            }),
            prisma.courseEnrollment.groupBy({
              by: ["courseId"],
              where: {
                courseId: { in: courseIds },
                status: EnrollmentStatus.ACTIVE,
              },
              _count: { _all: true },
            }),
            prisma.resource.findMany({
              where: {
                courseId: { in: courseIds },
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
              select: {
                courseId: true,
                title: true,
                publishedAt: true,
                createdAt: true,
                downloadCount: true,
                viewCount: true,
                bookmarkCount: true,
                files: {
                  orderBy: { sortOrder: "asc" },
                  take: 1,
                  select: {
                    fileName: true,
                    mimeType: true,
                  },
                },
                author: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                  },
                },
              },
              orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
              take: Math.max(courseIds.length * 8, 24),
            }),
          ])
        : [[], [], []];
    const resourceCountByCourseId = new Map(
      resourceCounts.map((resourceCount) => [
        resourceCount.courseId,
        resourceCount._count._all,
      ]),
    );
    const activeCountByCourseId = new Map(
      activeEnrollmentCounts.map((enrollmentCount) => [
        enrollmentCount.courseId,
        enrollmentCount._count._all,
      ]),
    );
    const resourcesByCourseId = new Map<
      string,
      (typeof courseResources)[number][]
    >();

    for (const resource of courseResources) {
      if (!resource.courseId) {
        continue;
      }

      const resources = resourcesByCourseId.get(resource.courseId);

      if (resources) {
        resources.push(resource);
      } else {
        resourcesByCourseId.set(resource.courseId, [resource]);
      }
    }

    return courses.map((course) => {
      const resources = resourcesByCourseId.get(course.id) ?? [];
      const recentResource = resources[0];
      const trendingResource = resources.reduce<
        (typeof resources)[number] | null
      >(
        (current, resource) => {
          const resourceScore =
            resource.downloadCount + resource.viewCount + resource.bookmarkCount;
          const currentScore = current
            ? current.downloadCount + current.viewCount + current.bookmarkCount
            : -1;

          return resourceScore > currentScore ? resource : current;
        },
        null,
      );

      return {
        href: `/student/courses/${course.code}`,
        level: (course.level?.name ?? "Unassigned Level").toUpperCase(),
        code: course.code,
        title: course.title,
        progress: course.enrollments[0]?.progressPercent ?? 0,
        resources: resourceCountByCourseId.get(course.id) ?? 0,
        activeStudents: activeCountByCourseId.get(course.id) ?? 0,
        semester: formatSemester(course.semester),
        semesterValue: course.semester,
        department: course.department?.name ?? "Department",
        trend: trendingResource
          ? {
              title: trendingResource.title,
              tone:
                trendingResource.downloadCount >= trendingResource.viewCount
                  ? "orange"
                  : "green",
            }
          : undefined,
        recentUpload: recentResource
          ? {
              title: recentResource.files[0]?.fileName ?? recentResource.title,
              uploadedAt: formatRelativeCompactTime(
                recentResource.publishedAt ?? recentResource.createdAt,
              ),
              type:
                recentResource.files[0]?.mimeType?.includes("pdf") ||
                recentResource.files[0]?.fileName
                  ?.toLowerCase()
                  .endsWith(".pdf")
                  ? "pdf"
                  : "doc",
              avatarInitials: [
                getInitials(
                  recentResource.author?.firstName,
                  recentResource.author?.lastName,
                  recentResource.author?.email,
                ),
              ],
              extraAvatars: Math.max(
                0,
                (resourceCountByCourseId.get(course.id) ?? 0) - 1,
              ),
            }
          : undefined,
      };
    });
  },
  ["student-courses-for-level"],
  { revalidate: 300, tags: ["student-courses", "student-resources"] },
);

async function getStudentCoursesPageData(
  user: Awaited<ReturnType<typeof requireStudentUser>>,
  requestedLevel: string | null | undefined,
) {
  if (!user.studentProfile?.departmentId) {
    return {
      courses: [],
      selectedLevelLabel: "No level",
      selectedLevelCode: "",
      levels: [],
    };
  }

  const [levels, profileLevel] = await Promise.all([
    getCachedDepartmentCourseLevels(user.studentProfile.departmentId),
    user.studentProfile.levelId
      ? prisma.academicLevel.findUnique({
          where: { id: user.studentProfile.levelId },
          select: {
            code: true,
            name: true,
          },
        })
      : null,
  ]);
  const requestedLevelCode = normalizeLevelCode(requestedLevel);
  const currentLevelCode = profileLevel?.code ?? levels[0]?.code ?? "";
  const selectedLevel =
    levels.find((level) => level.code === requestedLevelCode) ??
    levels.find((level) => level.code === currentLevelCode) ??
    levels[0];

  if (!selectedLevel) {
    return {
      courses: [],
      selectedLevelLabel: profileLevel?.name.toUpperCase() ?? "No level",
      selectedLevelCode: "",
      levels,
    };
  }

  const courses = await getCachedStudentCoursesForLevel(
    user.studentProfile.departmentId,
    user.studentProfile.id,
    selectedLevel.code,
  );

  return {
    courses,
    selectedLevelLabel: selectedLevel.label,
    selectedLevelCode: selectedLevel.code,
    levels,
  };
}

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{
    level?: string | string[];
    semester?: string | string[];
  }>;
}) {
  const [user, query] = await Promise.all([requireStudentUser(), searchParams]);
  const { courses, levels, selectedLevelCode, selectedLevelLabel } =
    await getStudentCoursesPageData(user, getSearchParamValue(query.level));

  return (
    <StudentCoursesClient
      courses={courses}
      levels={levels}
      selectedLevelCode={selectedLevelCode}
      selectedLevelLabel={selectedLevelLabel}
      selectedSemester={getSearchParamValue(query.semester)}
    />
  );
}
