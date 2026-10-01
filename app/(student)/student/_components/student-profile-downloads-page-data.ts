import {
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { studentResourceFileProxyUrl } from "@/lib/student-resource-access";

import type { StudentDownloadedResource } from "./student-profile-downloads-data";
import type { StudentCourseResourceType } from "./student-course-resources-data";

function formatResourceType(type: ResourceType): StudentCourseResourceType {
  switch (type) {
    case ResourceType.LECTURE_NOTE:
      return "Lecturer Notes";
    case ResourceType.STUDENT_NOTE:
      return "Student Notes";
    case ResourceType.PAST_QUESTION:
    case ResourceType.PAST_QUESTION_SOLUTION:
      return "Past Questions";
    case ResourceType.SLIDE:
      return "Slides";
    case ResourceType.CODE_TEMPLATE:
      return "Code Template";
    case ResourceType.CHEAT_SHEET:
      return "Cheat Sheet";
    case ResourceType.TEXTBOOK:
    case ResourceType.HANDOUT:
    case ResourceType.LAB_MANUAL:
    case ResourceType.ASSIGNMENT:
    case ResourceType.ASSIGNMENT_SOLUTION:
    case ResourceType.OTHER:
      return "PDFs";
  }
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    notation: value >= 1000 ? "compact" : "standard",
  }).format(value);
}

function formatFileSize(sizeBytes: number | null | undefined) {
  if (!sizeBytes || sizeBytes <= 0) return "File";

  const units = ["B", "KB", "MB", "GB"];
  let size = sizeBytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(size >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatDownloadedAt(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getAuthorName(resource: {
  author: {
    email: string;
    firstName: string | null;
    lastName: string | null;
  } | null;
  sourceName: string | null;
}) {
  return (
    [resource.author?.firstName, resource.author?.lastName]
      .filter(Boolean)
      .join(" ") ||
    resource.author?.email ||
    resource.sourceName ||
    "Studora Library"
  );
}

export async function getStudentProfileDownloadsPageData(): Promise<StudentDownloadedResource[]> {
  const user = await requireStudentUser();

  const downloads = await prisma.resourceDownload.findMany({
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
          author: {
            select: {
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          course: {
            select: {
              code: true,
              title: true,
            },
          },
          downloadCount: true,
          files: {
            orderBy: { sortOrder: "asc" },
            select: {
              fileName: true,
              sizeBytes: true,
            },
            take: 1,
          },
          id: true,
          publishedAt: true,
          sourceName: true,
          sourceUrl: true,
          title: true,
          type: true,
          verifiedAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return downloads.map((download) => {
    const resource = download.resource;
    const file = resource.files[0];

    return {
      id: download.id,
      author: getAuthorName(resource),
      course: resource.course?.code ?? resource.course?.title ?? "Material",
      downloadedAt: formatDownloadedAt(download.createdAt),
      downloadedAtIso: download.createdAt.toISOString(),
      downloads: `${formatCompactNumber(resource.downloadCount)} Downloads`,
      downloadUrl:
        file || resource.sourceUrl
          ? studentResourceFileProxyUrl(resource.id, true)
          : undefined,
      resourceHref: `/student/home?document=${resource.id}`,
      size: formatFileSize(file?.sizeBytes),
      title: file?.fileName ?? resource.title,
      type: resource.type ? formatResourceType(resource.type) : "Post",
      uploadedAt: resource.publishedAt
        ? formatDownloadedAt(resource.publishedAt)
        : "Recently",
      verified: Boolean(resource.verifiedAt),
    };
  });
}
