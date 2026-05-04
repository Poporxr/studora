import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import type { StudentCourseSummary } from "../_components/student-course-data";
import { StudentCoursesClient } from "../_components/student-courses-client";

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

async function getStudentCourses(
  user: Awaited<ReturnType<typeof requireStudentUser>>,
): Promise<StudentCourseSummary[]> {
  if (!user.studentProfile?.departmentId) {
    return [];
  }

  const courses = await prisma.course.findMany({
    where: {
      departmentId: user.studentProfile.departmentId,
      isActive: true,
      deletedAt: null,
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
          studentProfileId: user.studentProfile.id,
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
}

export default async function CoursesPage() {
  const user = await requireStudentUser();
  const [courses, profileLevel] = await Promise.all([
    getStudentCourses(user),
    user.studentProfile
      ? prisma.studentProfile.findUnique({
          where: { id: user.studentProfile.id },
          select: {
            level: {
              select: {
                name: true,
              },
            },
          },
        })
      : null,
  ]);
  const defaultLevel = profileLevel?.level?.name.toUpperCase() ?? "All levels";

  return (
    <StudentCoursesClient
      courses={courses}
      defaultLevel={defaultLevel}
      studentInitials={getStudentInitials(user)}
    />
  );
}
