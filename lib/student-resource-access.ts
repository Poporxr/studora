import {
  EnrollmentStatus,
  Prisma,
  ResourceStatus,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import type { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

type StudentUser = Awaited<ReturnType<typeof requireStudentUser>>;

export function isResourceLookupValue(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function studentResourceFileProxyUrl(resourceId: string, download = false) {
  const params = new URLSearchParams({ resourceId });

  if (download) {
    params.set("download", "1");
  }

  return `/api/student/resource-file?${params.toString()}`;
}

export function getRequestIpAddress(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const firstForwardedIp = forwardedFor?.split(",")[0]?.trim();

  return (
    firstForwardedIp ||
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    null
  );
}

export async function getStudentCourseIds(user: StudentUser) {
  const profileId = user.studentProfile?.id;

  if (!profileId) {
    return [];
  }

  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      studentProfileId: profileId,
      status: EnrollmentStatus.ACTIVE,
    },
    select: { courseId: true },
  });

  return enrollments.map((enrollment) => enrollment.courseId);
}

export function buildAccessibleResourceWhere(
  resourceId: string,
  courseIds: string[],
): Prisma.ResourceWhereInput {
  return {
    deletedAt: null,
    status: ResourceStatus.APPROVED,
    OR: [
      ...(isResourceLookupValue(resourceId) ? [{ id: resourceId }] : []),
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
  };
}

export async function getAccessibleStudentResource(
  resourceId: string,
  user: StudentUser,
) {
  const courseIds = await getStudentCourseIds(user);

  return prisma.resource.findFirst({
    where: buildAccessibleResourceWhere(resourceId, courseIds),
    select: {
      id: true,
      authorId: true,
      courseId: true,
      sourceUrl: true,
      title: true,
      universityId: true,
      visibility: true,
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          fileKey: true,
          fileName: true,
          mimeType: true,
        },
        take: 1,
      },
    },
  });
}
