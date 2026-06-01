import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  FileCheck2,
  FileWarning,
  MoreVertical,
  Search,
  TrendingDown,
  TrendingUp,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  ResourceType,
  SubmissionStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { AdminSubmissionRowActions } from "../_components/submissions/AdminSubmissionRowActions";

export const revalidate = 120;

const adminTablePageSize = 12;

type SubmissionFilterKey = "order" | "status" | "type";
type SubmissionOrder = "latest" | "oldest";
type SubmissionFilters = Record<SubmissionFilterKey, string | null> & {
  page: number;
  query: string | null;
};
type SubmissionFilterOption = {
  label: string;
  value: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeSubmissionStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  if (normalized === SubmissionStatus.APPROVED) {
    return null;
  }

  return normalized && normalized in SubmissionStatus
    ? (normalized as SubmissionStatus)
    : null;
}

function normalizeResourceType(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in ResourceType
    ? (normalized as ResourceType)
    : null;
}

function normalizeOrder(value: string | null | undefined): SubmissionOrder {
  return value === "oldest" ? "oldest" : "latest";
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function submissionFileProxyUrl(submissionId: string) {
  const params = new URLSearchParams({ submissionId });

  return `/api/admin/pdf-preview?${params.toString()}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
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

function getExtension(fileName: string | null | undefined) {
  const extension = fileName?.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "");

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
    "border-slate-500/18 bg-slate-500/10 text-slate-300",
  ];

  return tones[index % tones.length];
}

function getAvatarTone(index: number) {
  const tones = [
    "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
    "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
    "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
    "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
    "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
  ];

  return tones[index % tones.length];
}

function getStatusTone(status: SubmissionStatus) {
  if (status === SubmissionStatus.APPROVED) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  if (status === SubmissionStatus.REJECTED || status === SubmissionStatus.WITHDRAWN) {
    return "border-rose-500/18 bg-rose-500/14 text-rose-200";
  }

  if (status === SubmissionStatus.CHANGES_REQUESTED) {
    return "border-sky-500/18 bg-sky-500/14 text-sky-200";
  }

  return "border-amber-500/18 bg-amber-500/14 text-amber-200";
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function submissionHref(id: string) {
  return `/admin/submissions/${id}`;
}

function courseHref(code: string) {
  return `/admin/courses/${code.toLowerCase().replace(/\s+/g, "")}`;
}

function submissionPageHref(filters: SubmissionFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.type) {
    params.set("type", filters.type);
  }

  if (filters.order) {
    params.set("order", filters.order);
  }

  if (page > 1) {
    params.set("page", page.toString());
  }

  const query = params.toString();

  return query ? `/admin/submissions?${query}` : "/admin/submissions";
}

function submissionFilterHref(
  filters: SubmissionFilters,
  key: SubmissionFilterKey,
  value: string | null,
) {
  return submissionPageHref({ ...filters, [key]: value, page: 1 }, 1);
}

function getPaginationItems(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);

  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page >= 1 && page <= totalPages) {
      pages.add(page);
    }
  }

  const sortedPages = Array.from(pages).sort((a, b) => a - b);
  const items: Array<number | "..."> = [];

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1];

    if (previousPage && page - previousPage > 1) {
      items.push("...");
    }

    items.push(page);
  });

  return items;
}

function SelectFilter({
  label,
  filterKey,
  filters,
  options,
}: {
  label: string;
  filterKey: SubmissionFilterKey;
  filters: SubmissionFilters;
  options: SubmissionFilterOption[];
}) {
  return (
    <details className="group relative">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25 [&::-webkit-details-marker]:hidden">
        <span className="max-w-[150px] truncate">{label}</span>
        <ChevronDown
          size={13}
          className="shrink-0 text-slate-500 transition group-open:rotate-180"
        />
      </summary>

      <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
        {options.map((option) => {
          const isSelected = filters[filterKey] === option.value;

          return (
            <Link
              key={option.value ?? "all"}
              href={submissionFilterHref(filters, filterKey, option.value)}
              className={`block px-3 py-2 text-[12px] transition ${
                isSelected
                  ? "bg-indigo-500/12 text-indigo-200"
                  : "text-slate-300 hover:bg-white/[0.04] hover:text-slate-100"
              }`}
            >
              {option.label}
            </Link>
          );
        })}
      </div>
    </details>
  );
}

async function getAdminSubmissionsPageData({
  order,
  page,
  searchQuery,
  status,
  type,
}: {
  order: string | null;
  page: number;
  searchQuery: string | null;
  status: string | null;
  type: string | null;
}) {
  const normalizedOrder = normalizeOrder(order);
  const normalizedQuery = searchQuery?.trim() || null;
  const normalizedStatus = normalizeSubmissionStatus(status);
  const normalizedType = normalizeResourceType(type);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const submissionWhere: Prisma.ResourceSubmissionWhereInput = {
    deletedAt: null,
    status: { not: SubmissionStatus.APPROVED },
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedType ? { type: normalizedType } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { title: { contains: normalizedQuery, mode: "insensitive" } },
            { description: { contains: normalizedQuery, mode: "insensitive" } },
            { course: { code: { contains: normalizedQuery.toUpperCase() } } },
            { course: { title: { contains: normalizedQuery, mode: "insensitive" } } },
            { submitter: { email: { contains: normalizedQuery, mode: "insensitive" } } },
            { submitter: { firstName: { contains: normalizedQuery, mode: "insensitive" } } },
            { submitter: { lastName: { contains: normalizedQuery, mode: "insensitive" } } },
            { files: { some: { fileName: { contains: normalizedQuery, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [
    submissions,
    filteredSubmissions,
    totalSubmissions,
    pendingSubmissions,
    approvedToday,
    rejectedToday,
  ] = await Promise.all([
    prisma.resourceSubmission.findMany({
      where: submissionWhere,
      orderBy:
        normalizedOrder === "oldest"
          ? [{ createdAt: "asc" }]
          : [{ createdAt: "desc" }],
      skip,
      take: adminTablePageSize,
      include: {
        course: { select: { code: true, title: true } },
        files: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: {
            fileName: true,
            sizeBytes: true,
            url: true,
          },
        },
        submitter: {
          select: {
            email: true,
            firstName: true,
            id: true,
            imageUrl: true,
            lastName: true,
            role: true,
            username: true,
          },
        },
      },
    }),
    prisma.resourceSubmission.count({ where: submissionWhere }),
    prisma.resourceSubmission.count({
      where: { deletedAt: null, status: { not: SubmissionStatus.APPROVED } },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        status: {
          in: [
            SubmissionStatus.SUBMITTED,
            SubmissionStatus.UNDER_REVIEW,
            SubmissionStatus.CHANGES_REQUESTED,
          ],
        },
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        reviewedAt: { gte: today, lt: tomorrow },
        status: SubmissionStatus.APPROVED,
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        reviewedAt: { gte: today, lt: tomorrow },
        status: SubmissionStatus.REJECTED,
      },
    }),
  ]);

  const filters: SubmissionFilters = {
    order: normalizedOrder === "oldest" ? "oldest" : null,
    page: currentPage,
    query: normalizedQuery,
    status: normalizedStatus,
    type: normalizedType,
  };
  const pagination = {
    currentPage,
    hasNextPage: currentPage * adminTablePageSize < filteredSubmissions,
    hasPreviousPage: currentPage > 1,
    totalPages: Math.max(
      1,
      Math.ceil(filteredSubmissions / adminTablePageSize),
    ),
  };
  const filterOptions = {
    orders: [
      { label: "Latest Submitted", value: null },
      { label: "Oldest Submitted", value: "oldest" },
    ] satisfies SubmissionFilterOption[],
    statuses: [
      { label: "All Status", value: null },
      ...Object.values(SubmissionStatus)
        .filter((value) => value !== SubmissionStatus.APPROVED)
        .map((value) => ({
          label: formatEnumLabel(value),
          value,
        })),
    ] satisfies SubmissionFilterOption[],
    types: [
      { label: "All Types", value: null },
      ...Object.values(ResourceType).map((value) => ({
        label: formatEnumLabel(value),
        value,
      })),
    ] satisfies SubmissionFilterOption[],
  };
  const submitterImageUrls = await getLatestProfileImageUrls(
    submissions.map((submission) => submission.submitter.id),
  );

  return {
    rows: submissions.map((submission, index) => {
      const file = submission.files[0];
      const fileName = file?.fileName ?? submission.title;
      const extension = getExtension(fileName);
      const submitterName = formatUserName(submission.submitter);

      return {
        id: submission.id,
        course: submission.course?.code ?? "Unassigned",
        courseHref: submission.course ? courseHref(submission.course.code) : null,
        courseTitle: submission.course?.title ?? "No course mapped",
        courseTone: getCourseTone(index),
        ext: extension,
        extTone: getExtensionTone(extension),
        fileName,
        fileUrl: file ? submissionFileProxyUrl(submission.id) : null,
        size: formatFileSize(file?.sizeBytes),
        rawStatus: submission.status,
        status: formatEnumLabel(submission.status),
        statusTone: getStatusTone(submission.status),
        submittedAt: dateFormatter.format(submission.createdAt),
        submittedBy: submitterName,
        submittedByImageUrl: getResolvedProfileImageUrl({
          fallbackUrl: submission.submitter.imageUrl,
          latestImageUrls: submitterImageUrls,
          userId: submission.submitter.id,
        }),
        submittedByMeta: formatEnumLabel(submission.submitter.role),
        type: formatEnumLabel(submission.type),
        avatarTone: getAvatarTone(index),
      };
    }),
    filterOptions,
    filters,
    pagination,
    stats: [
      {
        label: "Total Submissions",
        value: formatNumber(totalSubmissions),
        delta: formatNumber(filteredSubmissions),
        up: true,
        sub: "matching current view",
        icon: FileCheck2,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Pending Review",
        value: formatNumber(pendingSubmissions),
        delta: "queue",
        up: false,
        sub: "awaiting action",
        icon: Clock3,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Approved Today",
        value: formatNumber(approvedToday),
        delta: "today",
        up: true,
        sub: "cleared today",
        icon: CheckCircle2,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Rejected Today",
        value: formatNumber(rejectedToday),
        delta: "today",
        up: rejectedToday === 0,
        sub: "flagged today",
        icon: XCircle,
        iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      },
      {
        label: "Review States",
        value: formatNumber(Object.values(SubmissionStatus).length),
        delta: "live",
        up: true,
        sub: "moderation statuses",
        icon: FileWarning,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
    ],
  };
}

export default async function AdminSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    order?: string | string[];
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
    type?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const { filterOptions, filters, pagination, rows, stats } =
    await getAdminSubmissionsPageData({
      order: getSearchParamValue(query.order),
      page: getSearchParamNumber(query.page),
      searchQuery: getSearchParamValue(query.q),
      status: getSearchParamValue(query.status),
      type: getSearchParamValue(query.type),
    });
  const selectedOrderLabel =
    filterOptions.orders.find((option) => option.value === filters.order)
      ?.label ?? "Latest Submitted";
  const selectedStatusLabel =
    filterOptions.statuses.find((option) => option.value === filters.status)
      ?.label ?? "All Status";
  const selectedTypeLabel =
    filterOptions.types.find((option) => option.value === filters.type)
      ?.label ?? "All Types";
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Submissions
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Review and moderate all incoming resource submissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Submissions
          </button>
          <details className="group relative">
            <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-[11px] border border-[#334166] bg-[#111935] px-3.5 text-[13px] font-semibold text-slate-100 transition hover:border-indigo-500/30 hover:bg-[#151f3d] [&::-webkit-details-marker]:hidden">
              <MoreVertical size={14} className="text-indigo-300" />
              More actions
            </summary>
            <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
              <Link
                href="/admin/submissions"
                className="block px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
              >
                All review submissions
              </Link>
              <Link
                href="/admin/submissions?status=SUBMITTED"
                className="block px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
              >
                Submitted queue
              </Link>
              <Link
                href="/admin/submissions?status=UNDER_REVIEW"
                className="block px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
              >
                Under review
              </Link>
              <Link
                href="/admin/submissions?status=CHANGES_REQUESTED"
                className="block px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
              >
                Changes requested
              </Link>
              <Link
                href="/admin/submissions?status=REJECTED"
                className="block px-3 py-2 text-[12px] text-rose-300 transition hover:bg-rose-500/10"
              >
                Rejected submissions
              </Link>
            </div>
          </details>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                    stat.up
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {stat.up ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
                  {stat.delta}
                </span>
              </div>

              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              action="/admin/submissions"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {filters.status ? (
                <input type="hidden" name="status" value={filters.status} />
              ) : null}
              {filters.type ? (
                <input type="hidden" name="type" value={filters.type} />
              ) : null}
              {filters.order ? (
                <input type="hidden" name="order" value={filters.order} />
              ) : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search submissions"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={filters.query ?? ""}
                placeholder="Search file, submitter, or course..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <SelectFilter
                label={selectedStatusLabel}
                filterKey="status"
                filters={filters}
                options={filterOptions.statuses}
              />
              <SelectFilter
                label={selectedTypeLabel}
                filterKey="type"
                filters={filters}
                options={filterOptions.types}
              />
              <SelectFilter
                label={selectedOrderLabel}
                filterKey="order"
                filters={filters}
                options={filterOptions.orders}
              />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[31%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  File
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Course
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Type
                </th>
                <th className="w-[20%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Submitted By
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Submitted
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[8%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.length > 0 ? (
                rows.map((submission) => (
                  <tr
                    key={submission.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[8.5px] font-bold tracking-[0.03em] ${submission.extTone}`}
                        >
                          {submission.ext}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {submission.fileName}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            {submission.size}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${submission.courseTone}`}
                        title={submission.courseTitle}
                      >
                        {submission.course}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {submission.type}
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        {submission.submittedByImageUrl ? (
                          <Image
                            src={submission.submittedByImageUrl}
                            alt={`${submission.submittedBy} profile image`}
                            width={36}
                            height={36}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                            unoptimized
                          />
                        ) : (
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${submission.avatarTone}`}
                          >
                            {initials(submission.submittedBy)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {submission.submittedBy}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            {submission.submittedByMeta}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {submission.submittedAt}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${submission.statusTone}`}
                      >
                        {submission.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <AdminSubmissionRowActions
                        canApprove={submission.rawStatus !== SubmissionStatus.REJECTED}
                        canReject={submission.rawStatus !== SubmissionStatus.REJECTED}
                        courseHref={submission.courseHref}
                        fileName={submission.fileName}
                        fileUrl={submission.fileUrl}
                        submissionHref={submissionHref(submission.id)}
                        submissionId={submission.id}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-[12px] text-slate-500"
                  >
                    No submissions match those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-2">
          <Link
            href={
              pagination.hasPreviousPage
                ? submissionPageHref(filters, pagination.currentPage - 1)
                : submissionPageHref(filters, pagination.currentPage)
            }
            aria-disabled={!pagination.hasPreviousPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasPreviousPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronLeft size={14} />
          </Link>
          {paginationItems.map((item, index) =>
            item === "..." ? (
              <span
                key={`gap-${index}`}
                className="inline-flex h-8 w-8 items-center justify-center text-[12px] font-medium text-slate-600"
              >
                ...
              </span>
            ) : (
              <Link
                key={item}
                href={submissionPageHref(filters, item)}
                aria-current={
                  item === pagination.currentPage ? "page" : undefined
                }
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] border px-2 text-[12px] font-medium transition ${
                  item === pagination.currentPage
                    ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]"
                    : "border-[#25314d] bg-[#0b1120] text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                }`}
              >
                {item}
              </Link>
            ),
          )}
          <Link
            href={
              pagination.hasNextPage
                ? submissionPageHref(filters, pagination.currentPage + 1)
                : submissionPageHref(filters, pagination.currentPage)
            }
            aria-disabled={!pagination.hasNextPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasNextPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}


