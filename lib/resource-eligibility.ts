import { type Prisma, ResourceStatus, ResourceVisibility, UserStatus } from "@/app/generated/prisma/client";

export function publishedResourceWhere(now = new Date()): Prisma.ResourceWhereInput {
  return {
    deletedAt: null,
    status: ResourceStatus.APPROVED,
    AND: [
      { OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
      { OR: [{ courseId: null }, { course: { isActive: true, deletedAt: null } }] },
      { OR: [{ authorId: null }, { author: { status: UserStatus.ACTIVE, deletedAt: null } }] },
    ],
  };
}

export function resourceVisibilityWhere(courseIds: string[] = []): Prisma.ResourceWhereInput {
  return { OR: [
    { visibility: { in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY] } },
    ...(courseIds.length ? [{ visibility: ResourceVisibility.COURSE_ONLY, courseId: { in: courseIds } }] : []),
  ] };
}
