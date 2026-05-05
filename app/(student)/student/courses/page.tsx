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

function getStudentInitials(user: Awaited<ReturnType<typeof requireStudentUser>>) {
  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;

  return displayName
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getSearchParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeLevelCode(value: string | null | undefined) {
  return value?.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() ?? null;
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
    const resourceCounts =
      courseIds.length > 0
        ? await prisma.resource.groupBy({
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
          })
        : [];
    const resourceCountByCourseId = new Map(
      resourceCounts.map((resourceCount) => [
        resourceCount.courseId,
        resourceCount._count._all,
      ]),
    );

    return courses.map((course) => ({
      href: `/student/courses/${course.code}`,
      level: (course.level?.name ?? "Unassigned Level").toUpperCase(),
      code: course.code,
      title: course.title,
      progress: course.enrollments[0]?.progressPercent ?? 0,
      resources: resourceCountByCourseId.get(course.id) ?? 0,
    }));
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
  searchParams: Promise<{ level?: string | string[] }>;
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
      studentInitials={getStudentInitials(user)}
    />
  );
}
