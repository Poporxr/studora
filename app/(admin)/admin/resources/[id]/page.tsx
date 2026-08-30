import { notFound } from "next/navigation";

import { PostKind, ResourceStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  AdminResourceDetailPageClient,
  type AdminResourceDetail,
  type AdminResourceDetailItem,
  type AdminResourceTag,
} from "../../_components/resources/AdminResourceDetailPageClient";
import { AdminCommentsPanel } from "../../_components/content/AdminCommentsPanel";

export const revalidate = 120;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatSemester(value: number | null | undefined) {
  if (!value) {
    return "Unassigned";
  }

  if (value === 1) {
    return "First Semester";
  }

  if (value === 2) {
    return "Second Semester";
  }

  return `Semester ${value}`;
}

function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) {
    return "No file";
  }

  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${bytes} B`;
}

function getExtension(fileName: string | null | undefined, sourceUrl: string | null) {
  const source = fileName || sourceUrl || "";
  const extension = source.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "");

  return extension ? extension.slice(0, 4).toUpperCase() : "FILE";
}

function getExtensionTone(extension: string) {
  if (extension === "PDF") {
    return "bg-rose-400 text-rose-950";
  }

  if (["DOC", "DOCX"].includes(extension)) {
    return "bg-sky-400 text-sky-950";
  }

  if (["PPT", "PPTX"].includes(extension)) {
    return "bg-violet-400 text-violet-950";
  }

  if (["ZIP", "RAR"].includes(extension)) {
    return "bg-emerald-400 text-emerald-950";
  }

  return "bg-slate-300 text-slate-950";
}

function resourceFileProxyUrl(resourceId: string, download = false) {
  const params = new URLSearchParams({ resourceId });

  if (download) {
    params.set("download", "1");
  }

  return `/api/admin/pdf-preview?${params.toString()}`;
}

function getStatusTone(status: ResourceStatus) {
  if (status === ResourceStatus.APPROVED) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  if (status === ResourceStatus.PENDING_REVIEW) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  if (status === ResourceStatus.REJECTED || status === ResourceStatus.ARCHIVED) {
    return "border-rose-500/18 bg-rose-500/14 text-rose-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getTagTone(index: number) {
  const tones = [
    "border-violet-500/20 bg-violet-500/10 text-violet-200",
    "border-sky-500/20 bg-sky-500/10 text-sky-200",
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-200",
    "border-amber-500/20 bg-amber-500/10 text-amber-200",
  ];

  return tones[index % tones.length];
}

function formatUserName(user: {
  firstName: string | null;
  lastName: string | null;
  email: string;
} | null) {
  if (!user) {
    return "Admin User";
  }

  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return name || user.email;
}

async function getAdminResourceDetailPageData(id: string) {
  if (!isUuid(id)) {
    return null;
  }

  const resource = await prisma.resource.findFirst({
    where: { id, deletedAt: null, kind: PostKind.RESOURCE },
    include: {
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
          semester: true,
          title: true,
          department: { select: { name: true } },
          level: { select: { name: true } },
        },
      },
      files: {
        orderBy: { sortOrder: "asc" },
        include: {
          uploadedDocument: {
            select: {
              _count: {
                select: {
                  chunks: true,
                  previewPages: true,
                },
              },
              processingError: true,
              processingStatus: true,
              thumbnailUrl: true,
            },
          },
        },
        take: 1,
      },
      term: {
        select: {
          name: true,
          semester: true,
          session: true,
        },
      },
    },
  });

  if (!resource) {
    return null;
  }

  const now = new Date();
  const chartWindows = Array.from({ length: 17 }, (_, index) => {
    const start = new Date(now);
    start.setDate(now.getDate() - (16 - index));
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(start.getDate() + 1);

    return { start, end };
  });
  const [uniqueViewers, chartCounts] = await Promise.all([
    prisma.resourceView.findMany({
      where: { resourceId: resource.id, userId: { not: null } },
      distinct: ["userId"],
      select: { userId: true },
    }),
    Promise.all(
      chartWindows.map(({ start, end }) =>
        prisma.resourceView.count({
          where: {
            resourceId: resource.id,
            createdAt: { gte: start, lt: end },
          },
        }),
      ),
    ),
  ]);
  const maxChartCount = Math.max(...chartCounts, 1);
  const chartBars = chartCounts.map((count) =>
    Math.max(8, Math.round((count / maxChartCount) * 100)),
  );
  const file = resource.files[0];
  const extension = getExtension(file?.fileName, resource.sourceUrl);
  const fileUrl = file ? resourceFileProxyUrl(resource.id) : "#";
  const downloadUrl = file ? resourceFileProxyUrl(resource.id, true) : "#";
  const department = resource.course?.department?.name ?? "Unassigned Department";
  const semester =
    resource.term?.name ??
    formatSemester(resource.term?.semester ?? resource.course?.semester);
  const resourceDetail: AdminResourceDetail = {
    aiProcessing: file?.uploadedDocument
      ? {
          chunkCount: file.uploadedDocument._count.chunks,
          error: file.uploadedDocument.processingError,
          hasPreviews: file.uploadedDocument._count.previewPages > 0,
          hasThumbnail: Boolean(file.uploadedDocument.thumbnailUrl),
          status: file.uploadedDocument.processingStatus,
        }
      : null,
    id: resource.id,
    title: resource.title,
    status: formatEnumLabel(resource.status),
    statusTone: getStatusTone(resource.status),
    course: resource.course
      ? `${resource.course.code} - ${resource.course.title}`
      : "Unassigned Course",
    department,
    uploader: formatUserName(resource.author),
    email: resource.author?.email ?? "No email",
    uploadedAt: dateFormatter.format(resource.createdAt),
    submittedAt: dateTimeFormatter.format(resource.createdAt),
    description:
      resource.description ??
      "No description has been added for this resource yet.",
    descriptionValue: resource.description ?? "",
    size: formatFileSize(file?.sizeBytes),
    pages: file?.pageCount ? formatNumber(file.pageCount) : "N/A",
    type: resource.type ? formatEnumLabel(resource.type) : "Post",
    year: resource.term?.session ?? "Unassigned",
    semester,
    filename: file?.fileName ?? resource.sourceName ?? resource.slug,
    path: file?.fileKey ?? resource.sourceUrl ?? "No storage path",
    fileUrl,
    downloadUrl,
    ext: extension,
    extTone: getExtensionTone(extension),
    views: formatNumber(resource.viewCount),
    downloads: formatNumber(resource.downloadCount),
    users: formatNumber(uniqueViewers.length),
    reviewNote: resource.rejectedReason ?? "",
  };
  const detailItems: AdminResourceDetailItem[] = [
    { label: "File Size", value: resourceDetail.size, icon: "file" },
    { label: "Pages", value: resourceDetail.pages, icon: "layers" },
    { label: "File Type", value: resourceDetail.type, icon: "folder" },
    {
      label: "Course Code",
      value: resource.course?.code ?? "Unassigned",
      icon: "course",
    },
    { label: "Academic Year", value: resourceDetail.year, icon: "calendar" },
    { label: "Semester", value: resourceDetail.semester, icon: "semester" },
  ];
  const tags: AdminResourceTag[] = [
    ...resource.tags,
    resource.course?.code,
    resource.type ? formatEnumLabel(resource.type) : null,
  ]
    .filter((tag): tag is string => Boolean(tag))
    .map((tag, index) => ({
      label: tag,
      className: getTagTone(index),
    }));

  return {
    chartBars,
    detailItems,
    resource: resourceDetail,
    tags,
  };
}

export default async function AdminResourceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pageData = await getAdminResourceDetailPageData(id);

  if (!pageData) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <AdminResourceDetailPageClient {...pageData} />
      <div className="mx-auto w-full max-w-[1480px]"><AdminCommentsPanel resourceId={id} /></div>
    </div>
  );
}
