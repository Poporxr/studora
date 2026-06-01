"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  MoreVertical,
  Download,
  Upload,
  TrendingUp,
  TrendingDown,
  Search,
  Folder,
  CheckCircle2,
  Clock3,
  XCircle,
  DownloadIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";
import { AdminConfirmModal } from "../AdminConfirmModal";
import { AdminUploadModal } from "../AdminUploadModal";

export type AdminResourceStatIcon =
  | "approved"
  | "downloads"
  | "folder"
  | "pending"
  | "rejected";

export type AdminResourceStat = {
  label: string;
  value: string;
  delta: string;
  up: boolean;
  sub: string;
  icon: AdminResourceStatIcon;
  iconBg: string;
};

export type AdminResourceRow = {
  id: string;
  name: string;
  size: string;
  ext: string;
  extTone: string;
  course: string;
  courseTone: string;
  uploader: string;
  role: string;
  downloads: string;
  status: string;
  statusTone: string;
};

export type AdminResourceFilters = {
  course: string | null;
  order: string;
  page: number;
  query: string | null;
  status: string | null;
  type: string | null;
};

export type AdminResourceFilterOption = {
  label: string;
  value: string | null;
};

export type AdminResourcePagination = {
  currentPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  totalPages: number;
};

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

const statIcons: Record<AdminResourceStatIcon, typeof Folder> = {
  approved: CheckCircle2,
  downloads: DownloadIcon,
  folder: Folder,
  pending: Clock3,
  rejected: XCircle,
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatCompactDownloads(value: string) {
  const numericValue = Number(value.replace(/,/g, ""));

  if (numericValue >= 1000) {
    const compact = numericValue / 1000;
    return `${compact.toFixed(compact >= 10 ? 0 : 1)}k`;
  }

  return value;
}

function resourceHref(
  filters: AdminResourceFilters,
  next: Partial<AdminResourceFilters>,
) {
  const params = new URLSearchParams();
  const merged = { ...filters, ...next };

  if (merged.course) {
    params.set("course", merged.course);
  }

  if (merged.type) {
    params.set("type", merged.type);
  }

  if (merged.status) {
    params.set("status", merged.status);
  }

  if (merged.order && merged.order !== "latest") {
    params.set("order", merged.order);
  }

  if (merged.query) {
    params.set("q", merged.query);
  }

  if (merged.page && merged.page > 1) {
    params.set("page", merged.page.toString());
  }

  const query = params.toString();

  return query ? `/admin/resources?${query}` : "/admin/resources";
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
  filterKey,
  filters,
  label,
  options,
}: {
  filterKey: "course" | "order" | "status" | "type";
  filters: AdminResourceFilters;
  label: string;
  options: AdminResourceFilterOption[];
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
      <div className="absolute right-0 top-10 z-50 w-60 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
        {options.map((option, index) => {
          const currentValue = filters[filterKey];
          const isSelected = currentValue === option.value;

          return (
            <Link
              key={`${filterKey}-${option.value ?? "all"}-${index}`}
              href={resourceHref(filters, {
                [filterKey]: option.value,
                page: 1,
              })}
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

export function AdminResourcesPageClient({
  filterOptions,
  filters,
  pagination,
  resources,
  stats,
}: {
  filterOptions: {
    courses: AdminResourceFilterOption[];
    orders: AdminResourceFilterOption[];
    statuses: AdminResourceFilterOption[];
    types: AdminResourceFilterOption[];
  };
  filters: AdminResourceFilters;
  pagination: AdminResourcePagination;
  resources: AdminResourceRow[];
  stats: AdminResourceStat[];
}) {
  const router = useRouter();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const selectedCourseLabel =
    filterOptions.courses.find((option) => option.value === filters.course)
      ?.label ?? "All Courses";
  const selectedOrderLabel =
    filterOptions.orders.find((option) => option.value === filters.order)?.label ??
    "Latest Uploaded";
  const selectedStatusLabel =
    filterOptions.statuses.find((option) => option.value === filters.status)
      ?.label ?? "All Status";
  const selectedTypeLabel =
    filterOptions.types.find((option) => option.value === filters.type)?.label ??
    "All Types";
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  async function uploadResource(formData: FormData) {
    const response = await clientRateLimitedFetch(
      "/api/admin/resources",
      {
        body: formData,
        method: "POST",
      },
      {
        key: "admin-resource-upload",
        limit: 5,
        minIntervalMs: 2000,
        windowMs: 60_000,
      },
    );
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;

    if (!response.ok) {
      throw new Error(payload?.error ?? "Could not upload this resource.");
    }

    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Resources
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage and moderate all learning resources on the platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <Upload size={14} />
            Upload Resource
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => {
            const Icon = statIcons[stat.icon];

            return (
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
                  <Icon className="h-3 w-3" strokeWidth={2} />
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
                      : stat.label === "Rejected"
                        ? "bg-rose-500/10 text-rose-300"
                        : "bg-amber-500/10 text-amber-300"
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
            );
          })}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:flex-nowrap">
              <form
                action="/admin/resources"
                className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
              >
                {filters.course ? (
                  <input type="hidden" name="course" value={filters.course} />
                ) : null}
                {filters.type ? (
                  <input type="hidden" name="type" value={filters.type} />
                ) : null}
                {filters.status ? (
                  <input type="hidden" name="status" value={filters.status} />
                ) : null}
                {filters.order !== "latest" ? (
                  <input type="hidden" name="order" value={filters.order} />
                ) : null}
                <button
                  type="submit"
                  className="shrink-0 text-slate-500 transition hover:text-slate-300"
                  aria-label="Search resources"
                >
                  <Search size={15} />
                </button>
                <input
                  name="q"
                  defaultValue={filters.query ?? ""}
                  placeholder="Search resources or courses..."
                  className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
                />
              </form>

              <div className="flex flex-wrap gap-2">
                <SelectFilter
                  filterKey="course"
                  filters={filters}
                  label={selectedCourseLabel}
                  options={filterOptions.courses}
                />
                <SelectFilter
                  filterKey="type"
                  filters={filters}
                  label={selectedTypeLabel}
                  options={filterOptions.types}
                />
                <SelectFilter
                  filterKey="status"
                  filters={filters}
                  label={selectedStatusLabel}
                  options={filterOptions.statuses}
                />
                <SelectFilter
                  filterKey="order"
                  filters={filters}
                  label={selectedOrderLabel}
                  options={filterOptions.orders}
                />
              </div>
            </div>
          </div>
        </div>

        <table className="w-full table-fixed border-collapse">
          <thead>
            <tr className="bg-[#0f1629]">
              <th className="w-[40%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Resource
              </th>
              <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Course
              </th>
              <th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Uploader
              </th>
              <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Downloads
              </th>
              <th className="w-[8%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Status
              </th>
              <th className="w-[7%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {resources.length > 0 ? (
              resources.map((resource) => (
                <tr
                  key={resource.id}
                  onClick={() => router.push(`/admin/resources/${resource.id}`)}
                  className="cursor-pointer border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                <td className="px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[8.5px] font-bold tracking-[0.03em] ${resource.extTone}`}
                    >
                      {resource.ext}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-medium text-slate-100">
                        {resource.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {resource.size}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="px-3 py-3.5">
                  <span
                    className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${resource.courseTone}`}
                  >
                    {resource.course}
                  </span>
                </td>

                <td className="px-3 py-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[10px] font-semibold text-slate-900">
                      {initials(resource.uploader)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-medium text-slate-100">
                        {resource.uploader}
                      </div>
                      <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                        {resource.role}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="px-3 py-3.5 text-[12.5px] font-medium text-slate-100">
                  {formatCompactDownloads(resource.downloads)}
                </td>

                <td className="px-3 py-3.5 pr-4">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${resource.statusTone}`}
                  >
                    {resource.status}
                  </span>
                </td>

                <td className="px-4 py-3.5">
                  <div className="flex justify-center">
                    <div className="relative" ref={openMenuId === resource.id ? menuRef : null}>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpenMenuId((current) =>
                            current === resource.id ? null : resource.id,
                          );
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                      >
                        <MoreVertical size={12.5} />
                      </button>
                      {openMenuId === resource.id ? (
                        <div className="absolute right-0 top-9 z-50 w-40 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                          <Link
                            href={`/admin/resources/${resource.id}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuId(null);
                            }}
                            className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                          >
                            Open resource
                          </Link>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuId(null);
                            }}
                            className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                          >
                            Edit details
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuId(null);
                              setConfirmAction({
                                title: "Archive this resource?",
                                description: `${resource.name} will be hidden from student resource lists and preserved for admin review history.`,
                                confirmLabel: "Archive resource",
                                tone: "danger",
                              });
                            }}
                            className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                          >
                            Archive resource
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-[12px] text-slate-500"
                >
                  No resources match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1.5">
          <Link
            href={
              pagination.hasPreviousPage
                ? resourceHref(filters, { page: pagination.currentPage - 1 })
                : resourceHref(filters, { page: pagination.currentPage })
            }
            aria-disabled={!pagination.hasPreviousPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasPreviousPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronLeft size={13} />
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
                href={resourceHref(filters, { page: item })}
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
          <Link
            href={
              pagination.hasNextPage
                ? resourceHref(filters, { page: pagination.currentPage + 1 })
                : resourceHref(filters, { page: pagination.currentPage })
            }
            aria-disabled={!pagination.hasNextPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasNextPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronRight size={13} />
          </Link>
        </div>
      </section>

      <AdminConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "Confirm"}
        tone={confirmAction?.tone}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => setConfirmAction(null)}
      />
      <AdminUploadModal
        open={uploadOpen}
        title="Upload resource files"
        description="Choose course materials, notes, past questions, slides, or supporting files to stage for resource review."
        accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.png,.jpg,.jpeg"
        onClose={() => setUploadOpen(false)}
        onUpload={uploadResource}
      />
    </div>
  );
}



