import {
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

import type {
  StudentSavedItem,
  StudentSavedItemKind,
} from "./student-profile-saved-data";

function formatResourceType(type: ResourceType): StudentSavedItemKind {
  switch (type) {
    case ResourceType.PAST_QUESTION:
    case ResourceType.PAST_QUESTION_SOLUTION:
      return "Past Questions";
    case ResourceType.SLIDE:
      return "Slides";
    case ResourceType.LECTURE_NOTE:
    case ResourceType.STUDENT_NOTE:
    case ResourceType.TEXTBOOK:
    case ResourceType.HANDOUT:
    case ResourceType.LAB_MANUAL:
    case ResourceType.ASSIGNMENT:
    case ResourceType.ASSIGNMENT_SOLUTION:
    case ResourceType.CODE_TEMPLATE:
    case ResourceType.CHEAT_SHEET:
    case ResourceType.OTHER:
      return "Lecture Notes";
  }
}

function formatSavedAt(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export async function getStudentProfileSavedPageData(): Promise<StudentSavedItem[]> {
  const user = await requireStudentUser();

  const bookmarks = await prisma.resourceBookmark.findMany({
    where: {
      userId: user.id,
      resource: {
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
          course: {
            select: {
              code: true,
              title: true,
            },
          },
          description: true,
          files: {
            orderBy: { sortOrder: "asc" },
            select: {
              fileName: true,
            },
            take: 1,
          },
          id: true,
          title: true,
          type: true,
          verifiedAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return bookmarks.map((bookmark) => {
    const resource = bookmark.resource;
    const course = resource.course?.code ?? resource.course?.title ?? "Material";

    return {
      id: bookmark.id,
      course,
      href: `/student/home?document=${resource.id}`,
      kind: resource.type ? formatResourceType(resource.type) : "Post",
      note:
        bookmark.note ??
        resource.description ??
        "Clipped from course materials for quick access.",
      savedAt: formatSavedAt(bookmark.createdAt),
      savedAtIso: bookmark.createdAt.toISOString(),
      title: resource.files[0]?.fileName ?? resource.title,
      verified: Boolean(resource.verifiedAt),
    };
  });
}
