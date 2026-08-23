import {
  PostKind,
  ResourceStatus,
  ResourceType,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  AdminResourcesPageClient,
  type AdminResourceFilterOption,
  type AdminResourceFilters,
  type AdminResourcePagination,
  type AdminResourceRow,
  type AdminResourceStat,
} from "../_components/resources/AdminResourcesPageClient";

export const revalidate = 120;

const adminTablePageSize = 12;

type ResourceOrder = "latest" | "oldest" | "downloads";

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeCourseCode(value: string | null | undefined) {
  return value?.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() ?? null;
}

function normalizeResourceType(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in ResourceType
    ? (normalized as ResourceType)
    : null;
}

function normalizeResourceStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in ResourceStatus
    ? (normalized as ResourceStatus)
    : null;
}

function normalizeOrder(value: string | null | undefined): ResourceOrder {
  return value === "oldest" || value === "downloads" ? value : "latest";
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatPercent(value: number, total: number) {
  if (total === 0) {
    return "0%";
  }

  return `${((value / total) * 100).toFixed(1)}%`;
}

function formatDeltaPercent(current: number, previous: number) {
  if (previous === 0) {
    return current > 0 ? "100%" : "0%";
  }

  return `${Math.abs(((current - previous) / previous) * 100).toFixed(1)}%`;
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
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

function getCourseTone(index: number) {
  const tones = [
    "border-violet-500/18 bg-violet-500/14 text-violet-200",
    "border-sky-500/18 bg-sky-500/14 text-sky-200",
    "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    "border-amber-500/18 bg-amber-500/14 text-amber-200",
  ];

  return tones[index % tones.length];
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

function getCourseFilterOptions(
  courses: Array<{ code: string; title: string }>,
): AdminResourceFilterOption[] {
  const courseMap = new Map<string, string>();

  courses.forEach((course) => {
    const code = normalizeCourseCode(course.code);

    if (code && !courseMap.has(code)) {
      courseMap.set(code, course.title);
    }
  });

  return Array.from(courseMap, ([code, title]) => ({
    label: `${code} - ${title}`,
    value: code,
  }));
}

function getOrderBy(order: ResourceOrder): Prisma.ResourceOrderByWithRelationInput[] {
  if (order === "oldest") {
    return [{ createdAt: "asc" }, { title: "asc" }];
  }

  if (order === "downloads") {
    return [{ downloadCount: "desc" }, { updatedAt: "desc" }];
  }

  return [{ updatedAt: "desc" }, { title: "asc" }];
}

async function getAdminResourcesPageData({
  course,
  order,
  page,
  query,
  status,
  type,
}: {
  course: string | null;
  order: string | null;
  page: number;
  query: string | null;
  status: string | null;
  type: string | null;
}) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const previousThirtyDaysAgo = new Date(now);
  previousThirtyDaysAgo.setDate(previousThirtyDaysAgo.getDate() - 59);
  const normalizedCourse = normalizeCourseCode(course);
  const normalizedOrder = normalizeOrder(order);
  const normalizedQuery = query?.trim() || null;
  const normalizedCourseQuery = normalizeCourseCode(normalizedQuery);
  const normalizedStatus = normalizeResourceStatus(status);
  const normalizedType = normalizeResourceType(type);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const resourceWhere: Prisma.ResourceWhereInput = {
    deletedAt: null,
    kind: PostKind.RESOURCE,
    ...(normalizedType ? { type: normalizedType } : {}),
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedCourse ? { course: { code: normalizedCourse } } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { title: { contains: normalizedQuery, mode: "insensitive" } },
            { description: { contains: normalizedQuery, mode: "insensitive" } },
            { sourceName: { contains: normalizedQuery, mode: "insensitive" } },
            { tags: { has: normalizedQuery } },
            ...(normalizedCourseQuery
              ? [{ course: { code: { contains: normalizedCourseQuery } } }]
              : []),
            { course: { title: { contains: normalizedQuery, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [
    resources,
    filteredResources,
    totalResources,
    currentResources,
    previousResources,
    approvedResources,
    pendingResources,
    rejectedResources,
    currentRejectedResources,
    previousRejectedResources,
    downloadAggregate,
    currentDownloadAggregate,
    previousDownloadAggregate,
    courseOptions,
  ] = await Promise.all([
    prisma.resource.findMany({
      where: resourceWhere,
      orderBy: getOrderBy(normalizedOrder),
      skip,
      take: adminTablePageSize,
      include: {
        author: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
        course: {
          select: {
            code: true,
            title: true,
          },
        },
        files: {
          select: {
            fileName: true,
            sizeBytes: true,
          },
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
      },
    }),
    prisma.resource.count({ where: resourceWhere }),
    prisma.resource.count({ where: { deletedAt: null, kind: PostKind.RESOURCE } }),
    prisma.resource.count({
      where: { deletedAt: null, kind: PostKind.RESOURCE, createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        kind: PostKind.RESOURCE,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.resource.count({
      where: { deletedAt: null, kind: PostKind.RESOURCE, status: ResourceStatus.APPROVED },
    }),
    prisma.resource.count({
      where: { deletedAt: null, kind: PostKind.RESOURCE, status: ResourceStatus.PENDING_REVIEW },
    }),
    prisma.resource.count({
      where: { deletedAt: null, kind: PostKind.RESOURCE, status: ResourceStatus.REJECTED },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        kind: PostKind.RESOURCE,
        status: ResourceStatus.REJECTED,
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        kind: PostKind.RESOURCE,
        status: ResourceStatus.REJECTED,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.resource.aggregate({
      where: { deletedAt: null, kind: PostKind.RESOURCE },
      _sum: { downloadCount: true },
    }),
    prisma.resource.aggregate({
      where: { deletedAt: null, kind: PostKind.RESOURCE, createdAt: { gte: thirtyDaysAgo } },
      _sum: { downloadCount: true },
    }),
    prisma.resource.aggregate({
      where: {
        deletedAt: null,
        kind: PostKind.RESOURCE,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
      _sum: { downloadCount: true },
    }),
    prisma.course.findMany({
      where: { deletedAt: null, resources: { some: { deletedAt: null, kind: PostKind.RESOURCE } } },
      select: { code: true, title: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const filters: AdminResourceFilters = {
    course: normalizedCourse,
    order: normalizedOrder,
    page: currentPage,
    query: normalizedQuery,
    status: normalizedStatus,
    type: normalizedType,
  };
  const pagination: AdminResourcePagination = {
    currentPage,
    hasNextPage: currentPage * adminTablePageSize < filteredResources,
    hasPreviousPage: currentPage > 1,
    totalPages: Math.max(1, Math.ceil(filteredResources / adminTablePageSize)),
  };
  const filterOptions = {
    courses: [
      { label: "All Courses", value: null },
      ...getCourseFilterOptions(courseOptions),
    ] satisfies AdminResourceFilterOption[],
    orders: [
      { label: "Latest Uploaded", value: "latest" },
      { label: "Oldest Uploaded", value: "oldest" },
      { label: "Most Downloaded", value: "downloads" },
    ] satisfies AdminResourceFilterOption[],
    statuses: [
      { label: "All Status", value: null },
      ...Object.values(ResourceStatus).map((value) => ({
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies AdminResourceFilterOption[],
    types: [
      { label: "All Types", value: null },
      ...Object.values(ResourceType).map((value) => ({
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies AdminResourceFilterOption[],
  };
  const rows: AdminResourceRow[] = resources.map((resource, index) => {
    const file = resource.files[0];
    const extension = getExtension(file?.fileName, resource.sourceUrl);

    return {
      id: resource.id,
      course: resource.course?.code ?? "Unassigned",
      courseTone: getCourseTone(index),
      downloads: formatNumber(resource.downloadCount),
      ext: extension,
      extTone: getExtensionTone(extension),
      name: resource.title,
      role: resource.author ? formatEnumLabel(resource.author.role) : "System",
      size: formatFileSize(file?.sizeBytes),
      status: formatEnumLabel(resource.status),
      statusTone: getStatusTone(resource.status),
      uploader: formatUserName(resource.author),
    };
  });
  const stats: AdminResourceStat[] = [
    {
      label: "Total Resources",
      value: formatNumber(totalResources),
      delta: formatDeltaPercent(currentResources, previousResources),
      up: currentResources >= previousResources,
      sub: "vs last month",
      icon: "folder",
      iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
    },
    {
      label: "Approved",
      value: formatNumber(approvedResources),
      delta: formatPercent(approvedResources, totalResources),
      up: true,
      sub: "approval rate",
      icon: "approved",
      iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
    },
    {
      label: "Pending Review",
      value: formatNumber(pendingResources),
      delta: formatPercent(pendingResources, totalResources),
      up: false,
      sub: "needs attention",
      icon: "pending",
      iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
    },
    {
      label: "Rejected",
      value: formatNumber(rejectedResources),
      delta: formatDeltaPercent(currentRejectedResources, previousRejectedResources),
      up: currentRejectedResources <= previousRejectedResources,
      sub: "this month",
      icon: "rejected",
      iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
    },
    {
      label: "Downloads",
      value: formatNumber(downloadAggregate._sum.downloadCount ?? 0),
      delta: formatDeltaPercent(
        currentDownloadAggregate._sum.downloadCount ?? 0,
        previousDownloadAggregate._sum.downloadCount ?? 0,
      ),
      up:
        (currentDownloadAggregate._sum.downloadCount ?? 0) >=
        (previousDownloadAggregate._sum.downloadCount ?? 0),
      sub: "this month",
      icon: "downloads",
      iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    },
  ];

  return {
    filterOptions,
    filters,
    pagination,
    resources: rows,
    stats,
  };
}

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{
    course?: string | string[];
    order?: string | string[];
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
    type?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const pageData = await getAdminResourcesPageData({
    course: getSearchParamValue(query.course),
    order: getSearchParamValue(query.order),
    page: getSearchParamNumber(query.page),
    query: getSearchParamValue(query.q),
    status: getSearchParamValue(query.status),
    type: getSearchParamValue(query.type),
  });

  return <AdminResourcesPageClient {...pageData} />;
}
