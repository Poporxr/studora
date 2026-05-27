import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Flag,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  ResourceReportReason,
  ResourceReportStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminReportRowActions } from "../_components/reports/AdminReportRowActions";

export const revalidate = 60;

const adminReportsPageSize = 12;

type ReportOrder = "latest" | "oldest";

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in ResourceReportStatus
    ? (normalized as ResourceReportStatus)
    : null;
}

function normalizeReason(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in ResourceReportReason
    ? (normalized as ResourceReportReason)
    : null;
}

function normalizeOrder(value: string | null | undefined): ReportOrder {
  return value === "oldest" ? "oldest" : "latest";
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.email;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getStatusTone(status: ResourceReportStatus) {
  if (status === ResourceReportStatus.OPEN) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  if (status === ResourceReportStatus.REVIEWING) {
    return "border-sky-500/18 bg-sky-500/14 text-sky-200";
  }

  if (status === ResourceReportStatus.RESOLVED) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getReasonTone(reason: ResourceReportReason) {
  if (
    reason === ResourceReportReason.INAPPROPRIATE ||
    reason === ResourceReportReason.COPYRIGHT
  ) {
    return "border-rose-500/18 bg-rose-500/14 text-rose-200";
  }

  if (
    reason === ResourceReportReason.BROKEN_FILE ||
    reason === ResourceReportReason.WRONG_COURSE
  ) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  return "border-violet-500/18 bg-violet-500/14 text-violet-200";
}

function reportHref(
  filters: {
    order: ReportOrder;
    page: number;
    query: string | null;
    reason: ResourceReportReason | null;
    status: ResourceReportStatus | null;
  },
  next: Partial<{
    order: ReportOrder;
    page: number;
    query: string | null;
    reason: ResourceReportReason | null;
    status: ResourceReportStatus | null;
  }>,
) {
  const merged = { ...filters, ...next };
  const params = new URLSearchParams();

  if (merged.status) params.set("status", merged.status);
  if (merged.reason) params.set("reason", merged.reason);
  if (merged.order !== "latest") params.set("order", merged.order);
  if (merged.query) params.set("q", merged.query);
  if (merged.page > 1) params.set("page", merged.page.toString());

  const query = params.toString();

  return query ? `/admin/reports?${query}` : "/admin/reports";
}

function getPaginationItems(currentPage: number, totalPages: number) {
  const pages = new Set([1, totalPages]);

  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page >= 1 && page <= totalPages) pages.add(page);
  }

  const sortedPages = Array.from(pages).sort((a, b) => a - b);
  const items: Array<number | "..."> = [];

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1];

    if (previousPage && page - previousPage > 1) items.push("...");
    items.push(page);
  });

  return items;
}

function getOrderBy(order: ReportOrder): Prisma.ResourceReportOrderByWithRelationInput[] {
  return order === "oldest"
    ? [{ createdAt: "asc" }]
    : [{ createdAt: "desc" }];
}

async function getAdminReportsPageData({
  order,
  page,
  query,
  reason,
  status,
}: {
  order: string | null;
  page: number;
  query: string | null;
  reason: string | null;
  status: string | null;
}) {
  const normalizedQuery = query?.trim() || null;
  const normalizedStatus = normalizeStatus(status);
  const normalizedReason = normalizeReason(reason);
  const normalizedOrder = normalizeOrder(order);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminReportsPageSize;
  const reportWhere: Prisma.ResourceReportWhereInput = {
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedReason ? { reason: normalizedReason } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { note: { contains: normalizedQuery, mode: "insensitive" } },
            { resolutionNote: { contains: normalizedQuery, mode: "insensitive" } },
            {
              reporter: {
                email: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
            {
              reporter: {
                firstName: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
            {
              reporter: {
                lastName: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
            {
              resource: {
                title: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
            {
              resource: {
                course: {
                  code: { contains: normalizedQuery.toUpperCase() },
                },
              },
            },
          ],
        }
      : {}),
  };

  const [reports, filteredReports, totalReports, openReports, reviewingReports, resolvedReports, dismissedReports] =
    await Promise.all([
      prisma.resourceReport.findMany({
        where: reportWhere,
        orderBy: getOrderBy(normalizedOrder),
        skip,
        take: adminReportsPageSize,
        include: {
          reporter: {
            select: {
              email: true,
              firstName: true,
              id: true,
              lastName: true,
            },
          },
          resource: {
            select: {
              id: true,
              slug: true,
              title: true,
              course: {
                select: {
                  code: true,
                  title: true,
                },
              },
            },
          },
          reviewedBy: {
            select: {
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
      prisma.resourceReport.count({ where: reportWhere }),
      prisma.resourceReport.count(),
      prisma.resourceReport.count({ where: { status: ResourceReportStatus.OPEN } }),
      prisma.resourceReport.count({
        where: { status: ResourceReportStatus.REVIEWING },
      }),
      prisma.resourceReport.count({
        where: { status: ResourceReportStatus.RESOLVED },
      }),
      prisma.resourceReport.count({
        where: { status: ResourceReportStatus.DISMISSED },
      }),
    ]);

  const filters = {
    order: normalizedOrder,
    page: currentPage,
    query: normalizedQuery,
    reason: normalizedReason,
    status: normalizedStatus,
  };
  const pagination = {
    currentPage,
    hasNextPage: currentPage * adminReportsPageSize < filteredReports,
    hasPreviousPage: currentPage > 1,
    totalPages: Math.max(1, Math.ceil(filteredReports / adminReportsPageSize)),
  };

  return {
    filters,
    pagination,
    reports,
    stats: [
      {
        href: "/admin/reports",
        icon: Flag,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
        label: "Total Reports",
        sub: "all time",
        value: formatNumber(totalReports),
      },
      {
        href: "/admin/reports?status=OPEN",
        icon: AlertTriangle,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
        label: "Open",
        sub: "needs triage",
        value: formatNumber(openReports),
      },
      {
        href: "/admin/reports?status=REVIEWING",
        icon: Clock3,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
        label: "Reviewing",
        sub: "in progress",
        value: formatNumber(reviewingReports),
      },
      {
        href: "/admin/reports?status=RESOLVED",
        icon: CheckCircle2,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
        label: "Resolved",
        sub: "actioned reports",
        value: formatNumber(resolvedReports),
      },
      {
        href: "/admin/reports?status=DISMISSED",
        icon: XCircle,
        iconBg: "bg-slate-500/10 border-slate-500/20 text-slate-300",
        label: "Dismissed",
        sub: "closed reports",
        value: formatNumber(dismissedReports),
      },
    ],
  };
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    order?: string | string[];
    page?: string | string[];
    q?: string | string[];
    reason?: string | string[];
    status?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const { filters, pagination, reports, stats } = await getAdminReportsPageData({
    order: getSearchParamValue(query.order),
    page: getSearchParamNumber(query.page),
    query: getSearchParamValue(query.q),
    reason: getSearchParamValue(query.reason),
    status: getSearchParamValue(query.status),
  });
  const selectedStatusLabel = filters.status
    ? formatEnumLabel(filters.status)
    : "All Status";
  const selectedReasonLabel = filters.reason
    ? formatEnumLabel(filters.reason)
    : "All Reasons";
  const selectedOrderLabel =
    filters.order === "oldest" ? "Oldest First" : "Latest First";
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Reports
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Review student reports, check affected resources, and close moderation cases.
          </p>
        </div>

        <Link
          href="/admin/resources"
          className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
        >
          <ShieldCheck size={14} />
          Resource moderation
        </Link>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <Link
                key={stat.label}
                href={stat.href}
                className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                    {stat.label}
                  </p>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                  >
                    <Icon className="h-3 w-3" strokeWidth={2} />
                  </div>
                </div>
                <h3 className="mt-2 text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              action="/admin/reports"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[360px] lg:w-[460px]"
            >
              {filters.status ? (
                <input type="hidden" name="status" value={filters.status} />
              ) : null}
              {filters.reason ? (
                <input type="hidden" name="reason" value={filters.reason} />
              ) : null}
              {filters.order !== "latest" ? (
                <input type="hidden" name="order" value={filters.order} />
              ) : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search reports"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={filters.query ?? ""}
                placeholder="Search reports, resources, or reporters..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <FilterMenu
                label={selectedStatusLabel}
                options={[
                  { label: "All Status", href: reportHref(filters, { status: null, page: 1 }) },
                  ...Object.values(ResourceReportStatus).map((value) => ({
                    label: formatEnumLabel(value),
                    href: reportHref(filters, { status: value, page: 1 }),
                  })),
                ]}
              />
              <FilterMenu
                label={selectedReasonLabel}
                options={[
                  { label: "All Reasons", href: reportHref(filters, { reason: null, page: 1 }) },
                  ...Object.values(ResourceReportReason).map((value) => ({
                    label: formatEnumLabel(value),
                    href: reportHref(filters, { reason: value, page: 1 }),
                  })),
                ]}
              />
              <FilterMenu
                label={selectedOrderLabel}
                options={[
                  { label: "Latest First", href: reportHref(filters, { order: "latest", page: 1 }) },
                  { label: "Oldest First", href: reportHref(filters, { order: "oldest", page: 1 }) },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full min-w-[980px] table-fixed border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Reported resource
                </th>
                <th className="w-[18%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Reason
                </th>
                <th className="w-[20%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Reporter
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Date
                </th>
                <th className="w-[7%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {reports.length > 0 ? (
                reports.map((report) => {
                  const reporterName = formatUserName(report.reporter);
                  const reportHref = `/admin/reports/${report.id}`;
                  const resourceHref = `/admin/resources/${report.resource.id}`;
                  const reporterHref = `/admin/users/${report.reporter.id}`;

                  return (
                    <tr
                      key={report.id}
                      className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                    >
                      <td className="px-4 py-3.5">
                        <Link href={reportHref} className="block min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {report.resource.title}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-500">
                            {report.resource.course?.code ?? "Unassigned"} ·{" "}
                            {report.note || "No extra details provided."}
                          </div>
                        </Link>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${getReasonTone(report.reason)}`}
                        >
                          {formatEnumLabel(report.reason)}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <Link
                          href={reporterHref}
                          className="flex min-w-0 items-center gap-2.5"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[10px] font-semibold text-slate-900">
                            {initials(reporterName)}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[12.5px] font-medium text-slate-100">
                              {reporterName}
                            </span>
                            <span className="mt-0.5 block truncate text-[10.5px] text-slate-500">
                              {report.reporter.email}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${getStatusTone(report.status)}`}
                        >
                          {formatEnumLabel(report.status)}
                        </span>
                        {report.reviewedBy ? (
                          <p className="mt-1 truncate text-[10.5px] text-slate-500">
                            {formatUserName(report.reviewedBy)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3.5 text-[12px] text-slate-400">
                        {formatDate(report.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <AdminReportRowActions
                          reportId={report.id}
                          reporterHref={reporterHref}
                          resourceHref={resourceHref}
                          status={report.status}
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-[12px] text-slate-500"
                  >
                    No reports match those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1.5">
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
                href={reportHref(filters, { page: item })}
                aria-current={
                  item === pagination.currentPage ? "page" : undefined
                }
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[9px] border px-2 text-[12px] font-medium transition ${
                  item === pagination.currentPage
                    ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white"
                    : "border-[#25314d] bg-[#0b1120] text-slate-300 hover:border-indigo-500/25 hover:text-indigo-200"
                }`}
              >
                {item}
              </Link>
            ),
          )}
        </div>
      </section>
    </div>
  );
}

function FilterMenu({
  label,
  options,
}: {
  label: string;
  options: Array<{ href: string; label: string }>;
}) {
  return (
    <details className="group relative">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25 [&::-webkit-details-marker]:hidden">
        <span className="max-w-[150px] truncate">{label}</span>
      </summary>
      <div className="absolute right-0 top-10 z-50 w-52 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
        {options.map((option) => (
          <Link
            key={option.href}
            href={option.href}
            className="block px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
          >
            {option.label}
          </Link>
        ))}
      </div>
    </details>
  );
}
