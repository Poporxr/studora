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
  if (!user.studentProfile) {
    return [];
  }

  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      studentProfileId: user.studentProfile.id,
      status: EnrollmentStatus.ACTIVE,
    },
    include: {
      course: {
        include: {
          level: {
            select: {
              name: true,
              rank: true,
            },
          },
        },
      },
    },
    orderBy: [
      { course: { level: { rank: "asc" } } },
      { course: { code: "asc" } },
    ],
  });

  const courseIds = enrollments.map((enrollment) => enrollment.courseId);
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

  return enrollments.map((enrollment) => ({
    href: `/student/courses/${enrollment.course.code}`,
    level: (enrollment.course.level?.name ?? "Unassigned Level").toUpperCase(),
    code: enrollment.course.code,
    title: enrollment.course.title,
    progress: enrollment.progressPercent,
    resources: resourceCountByCourseId.get(enrollment.courseId) ?? 0,
  }));
}

export default async function CoursesPage() {
  const user = await requireStudentUser();
  const courses = await getStudentCourses(user);

  return (
    <StudentCoursesClient
      courses={courses}
      studentInitials={getStudentInitials(user)}
    />
  );
}
