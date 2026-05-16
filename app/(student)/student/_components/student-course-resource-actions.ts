"use server";

import {
  ResourceStatus,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";
import { updateTag } from "next/cache";

type BookmarkResult =
  | { ok: true; bookmarked: true; message: string }
  | { ok: false; bookmarked: false; message: string };

export async function bookmarkStudentCourseResource(
  resourceId: string,
): Promise<BookmarkResult> {
  const user = await requireStudentUser();
  const departmentId = user.studentProfile?.departmentId;

  if (!departmentId) {
    return {
      ok: false,
      bookmarked: false,
      message: "Complete your student profile before saving materials.",
    };
  }

  const resource = await prisma.resource.findFirst({
    where: {
      id: resourceId,
      deletedAt: null,
      status: ResourceStatus.APPROVED,
      visibility: {
        in: [
          ResourceVisibility.PUBLIC,
          ResourceVisibility.STUDENTS_ONLY,
          ResourceVisibility.COURSE_ONLY,
        ],
      },
      course: {
        departmentId,
        isActive: true,
        deletedAt: null,
      },
    },
    select: { id: true },
  });

  if (!resource) {
    return {
      ok: false,
      bookmarked: false,
      message: "This material is not available for your course.",
    };
  }

  const existingBookmark = await prisma.resourceBookmark.findUnique({
    where: {
      userId_resourceId: {
        userId: user.id,
        resourceId: resource.id,
      },
    },
    select: { id: true },
  });

  if (!existingBookmark) {
    await prisma.$transaction([
      prisma.resourceBookmark.create({
        data: {
          userId: user.id,
          resourceId: resource.id,
        },
      }),
      prisma.resource.update({
        where: { id: resource.id },
        data: {
          bookmarkCount: { increment: 1 },
        },
      }),
    ]);
  }

  updateTag("student-resources");
  updateTag("student-courses");
  await invalidateCacheScopes(["student-resource", "student-course"]);

  return {
    ok: true,
    bookmarked: true,
    message: existingBookmark ? "Already saved" : "Saved to bookmarks",
  };
}
