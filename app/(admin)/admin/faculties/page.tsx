import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";

import type { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { FacultyRowActions } from "../_components/AcademicRecordRowActions";
import { AddFacultyModal } from "../_components/faculties/AddFacultyModal";

export const revalidate = 120;

const adminTablePageSize = 12;

type FacultyFilterKey = "order" | "status" | "university";
type FacultyFilters = Record<FacultyFilterKey, string | null> & {
  page: number;
  query: string | null;
};
type FacultyFilterOption = {
  key: string;
  label: string;
  value: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function facultyFilterHref(
  filters: FacultyFilters,
  key: FacultyFilterKey,
  value: string | null,
) {
  const params = new URLSearchParams();
  const nextFilters = { ...filters, [key]: value };

  if (nextFilters.university) {
    params.set("university", nextFilters.university);
  }

  if (nextFilters.status) {
    params.set("status", nextFilters.status);
  }

  if (nextFilters.order) {
    params.set("order", nextFilters.order);
  }

  if (nextFilters.query) {
    params.set("q", nextFilters.query);
  }

  const query = params.toString();

  return query ? `/admin/faculties?${query}` : "/admin/faculties";
}

function facultyPageHref(filters: FacultyFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.university) {
    params.set("university", filters.university);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.order) {
    params.set("order", filters.order);
  }

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (page > 1) {
    params.set("page", page.toString());
  }

  const query = params.toString();

  return query ? `/admin/faculties?${query}` : "/admin/faculties";
}

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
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

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toLowerCase();

  return normalized === "active" || normalized === "inactive"
    ? normalized
    : null;
}

function normalizeOrder(value: string | null | undefined) {
  const normalized = value?.toLowerCase();

  if (normalized === "recent" || normalized === "name" || normalized === "oldest") {
    return normalized;
  }

  return null;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatPercentDelta(current: number, previous: number) {
  if (previous === 0) {
    return current > 0 ? "100%" : "0%";
  }

  return `${Math.abs(((current - previous) / previous) * 100).toFixed(1)}%`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getStatusTone(isActive: boolean) {
  return isActive
    ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
    : "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getAvatarTone(index: number) {
  const tones = [
    "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
    "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
    "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#e2e8f0,#f59e0b)] text-slate-900",
    "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  ];

  return tones[index % tones.length];
}

function SelectFilter({
  label,
  filterKey,
  filters,
  options,
}: {
  label: string;
  filterKey: FacultyFilterKey;
  filters: FacultyFilters;
  options: FacultyFilterOption[];
}) {
  return (
    <details name="faculty-filters" className="group relative">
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
              key={option.key}
              href={facultyFilterHref(filters, filterKey, option.value)}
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

async function getAdminFacultiesPageData({
  order,
  page,
  searchQuery,
  status,
  universityId,
}: {
  order: string | null;
  page: number;
  searchQuery: string | null;
  status: string | null;
  universityId: string | null;
}) {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const thirtyDaysAgo = addDays(today, -29);
  const previousThirtyDaysAgo = addDays(today, -59);
  const normalizedQuery = searchQuery?.trim() || null;
  const selectedUniversityId = universityId?.trim() || null;
  const normalizedStatus = normalizeStatus(status);
  const normalizedOrder = normalizeOrder(order);
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const facultyWhere: Prisma.FacultyWhereInput = {
    deletedAt: null,
    ...(selectedUniversityId ? { universityId: selectedUniversityId } : {}),
    ...(normalizedStatus ? { isActive: normalizedStatus === "active" } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { code: { contains: normalizedQuery.toUpperCase() } },
            { name: { contains: normalizedQuery, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const facultyOrderBy: Prisma.FacultyOrderByWithRelationInput[] =
    normalizedOrder === "recent"
      ? [{ updatedAt: "desc" }, { name: "asc" }]
      : normalizedOrder === "oldest"
        ? [{ createdAt: "asc" }, { name: "asc" }]
        : normalizedOrder === "name"
          ? [{ name: "asc" }]
          : [{ isActive: "desc" }, { name: "asc" }];

  const [
    faculties,
    filteredFaculties,
    institutionOptions,
    totalFaculties,
    currentFaculties,
    previousFaculties,
    totalDepartments,
    currentDepartments,
    previousDepartments,
    totalCourses,
    currentCourses,
    previousCourses,
    totalResources,
    currentResources,
    previousResources,
    inactiveFaculties,
  ] = await Promise.all([
    prisma.faculty.findMany({
      where: facultyWhere,
      orderBy: facultyOrderBy,
      skip,
      take: adminTablePageSize,
      include: {
        _count: {
          select: {
            departments: { where: { deletedAt: null } },
            courses: { where: { deletedAt: null } },
          },
        },
        courses: {
          where: { deletedAt: null },
          select: { id: true },
        },
      },
    }),
    prisma.faculty.count({ where: facultyWhere }),
    prisma.institution.findMany({
      where: { deletedAt: null, isActive: true },
      select: { id: true, name: true, shortName: true },
      orderBy: { name: "asc" },
    }),
    prisma.faculty.count({ where: { deletedAt: null } }),
    prisma.faculty.count({
      where: { deletedAt: null, createdAt: { gte: thirtyDaysAgo, lt: tomorrow } },
    }),
    prisma.faculty.count({
      where: { deletedAt: null, createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo } },
    }),
    prisma.department.count({ where: { deletedAt: null } }),
    prisma.department.count({
      where: { deletedAt: null, createdAt: { gte: thirtyDaysAgo, lt: tomorrow } },
    }),
    prisma.department.count({
      where: { deletedAt: null, createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo } },
    }),
    prisma.course.count({ where: { deletedAt: null } }),
    prisma.course.count({
      where: { deletedAt: null, createdAt: { gte: thirtyDaysAgo, lt: tomorrow } },
    }),
    prisma.course.count({
      where: { deletedAt: null, createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo } },
    }),
    prisma.resource.count({ where: { deletedAt: null, course: { facultyId: { not: null } } } }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo, lt: tomorrow },
        course: { facultyId: { not: null } },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        course: { facultyId: { not: null } },
      },
    }),
    prisma.faculty.count({ where: { deletedAt: null, isActive: false } }),
  ]);

  const courseIdToFacultyId = new Map<string, string>();
  for (const faculty of faculties) {
    for (const course of faculty.courses) {
      courseIdToFacultyId.set(course.id, faculty.id);
    }
  }

  const resourceCountsByCourse =
    courseIdToFacultyId.size > 0
      ? await prisma.resource.groupBy({
          by: ["courseId"],
          where: {
            deletedAt: null,
            courseId: { in: Array.from(courseIdToFacultyId.keys()) },
          },
          _count: { _all: true },
        })
      : [];

  const resourceCountsByFaculty = new Map<string, number>();
  for (const resourceCount of resourceCountsByCourse) {
    if (!resourceCount.courseId) {
      continue;
    }

    const facultyId = courseIdToFacultyId.get(resourceCount.courseId);
    if (!facultyId) {
      continue;
    }

    resourceCountsByFaculty.set(
      facultyId,
      (resourceCountsByFaculty.get(facultyId) ?? 0) + resourceCount._count._all,
    );
  }

  return {
    institutionOptions: institutionOptions.map((institution) => ({
      id: institution.id,
      label: institution.shortName
        ? `${institution.name} (${institution.shortName})`
        : institution.name,
    })),
    searchQuery: normalizedQuery,
    filters: {
      order: normalizedOrder,
      page: currentPage,
      query: normalizedQuery,
      status: normalizedStatus,
      university: selectedUniversityId,
    },
    filterOptions: {
      orders: [
        { key: "default-order", label: "Default Order", value: null },
        { key: "recent", label: "Recently Updated", value: "recent" },
        { key: "name", label: "Name A-Z", value: "name" },
        { key: "oldest", label: "Oldest Created", value: "oldest" },
      ],
      statuses: [
        { key: "all-status", label: "All Status", value: null },
        { key: "active", label: "Active", value: "active" },
        { key: "inactive", label: "Inactive", value: "inactive" },
      ],
      universities: [
        { key: "all-universities", label: "All Universities", value: null },
        ...institutionOptions.map((institution) => ({
          key: institution.id,
          label: institution.shortName
            ? `${institution.name} (${institution.shortName})`
            : institution.name,
          value: institution.id,
        })),
      ],
    },
    pagination: {
      currentPage,
      hasNextPage: currentPage * adminTablePageSize < filteredFaculties,
      hasPreviousPage: currentPage > 1,
      totalPages: Math.max(1, Math.ceil(filteredFaculties / adminTablePageSize)),
    },
    stats: [
      {
        label: "Faculties",
        value: formatNumber(totalFaculties),
        delta: `${formatNumber(currentFaculties)} new`,
        up: currentFaculties >= previousFaculties,
        sub: "academic groups",
        icon: Building2,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Departments",
        value: formatNumber(totalDepartments),
        delta: `${formatNumber(currentDepartments)} new`,
        up: currentDepartments >= previousDepartments,
        sub: "under faculties",
        icon: GraduationCap,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Courses",
        value: formatNumber(totalCourses),
        delta: formatPercentDelta(currentCourses, previousCourses),
        up: currentCourses >= previousCourses,
        sub: "mapped courses",
        icon: BookOpen,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Resources",
        value: formatNumber(totalResources),
        delta: formatPercentDelta(currentResources, previousResources),
        up: currentResources >= previousResources,
        sub: "attached materials",
        icon: FileText,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Needs Review",
        value: formatNumber(inactiveFaculties),
        delta: `${formatNumber(inactiveFaculties)} inactive`,
        up: inactiveFaculties === 0,
        sub: "faculty records",
        icon: Users,
        iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      },
    ],
    faculties: faculties.map((faculty, index) => ({
      id: faculty.id,
      code: faculty.code,
      description: faculty.description,
      isActive: faculty.isActive,
      name: faculty.name,
      dean: "Not assigned",
      departments: formatNumber(faculty._count.departments),
      courses: formatNumber(faculty._count.courses),
      resources: formatNumber(resourceCountsByFaculty.get(faculty.id) ?? 0),
      updated: dateFormatter.format(faculty.updatedAt),
      status: faculty.isActive ? "Active" : "Inactive",
      statusTone: getStatusTone(faculty.isActive),
      avatarTone: getAvatarTone(index),
      universityId: faculty.universityId,
    })),
  };
}

export default async function AdminFacultiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    order?: string | string[];
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
    university?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const {
    stats,
    faculties,
    filterOptions,
    filters,
    institutionOptions,
    pagination,
    searchQuery,
  } =
    await getAdminFacultiesPageData({
      order: getSearchParamValue(query.order),
      page: getSearchParamNumber(query.page),
      searchQuery: getSearchParamValue(query.q),
      status: getSearchParamValue(query.status),
      universityId: getSearchParamValue(query.university),
    });
  const selectedUniversityLabel =
    filterOptions.universities.find((option) => option.value === filters.university)
      ?.label ?? "All Universities";
  const selectedStatusLabel =
    filterOptions.statuses.find((option) => option.value === filters.status)
      ?.label ?? "All Status";
  const selectedOrderLabel =
    filterOptions.orders.find((option) => option.value === filters.order)?.label ??
    "Default Order";
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Faculties
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Create and manage faculties used by department creation forms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Faculties
          </button>
          <AddFacultyModal institutions={institutionOptions} />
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
              action="/admin/faculties"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {filters.university ? (
                <input type="hidden" name="university" value={filters.university} />
              ) : null}
              {filters.status ? (
                <input type="hidden" name="status" value={filters.status} />
              ) : null}
              {filters.order ? (
                <input type="hidden" name="order" value={filters.order} />
              ) : null}
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                name="q"
                defaultValue={searchQuery ?? ""}
                placeholder="Search faculties..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <SelectFilter
                label={selectedUniversityLabel}
                filterKey="university"
                filters={filters}
                options={filterOptions.universities}
              />
              <SelectFilter
                label={selectedStatusLabel}
                filterKey="status"
                filters={filters}
                options={filterOptions.statuses}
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
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[32%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculty
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Code
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Departments
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Courses
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Resources
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {faculties.length > 0 ? (
                faculties.map((faculty) => (
                  <tr
                    key={faculty.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${faculty.avatarTone}`}
                        >
                          {faculty.code}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {faculty.name}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            Dean: {faculty.dean}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-violet-200">
                        {faculty.code}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {faculty.departments}
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {faculty.courses}
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {faculty.resources}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${faculty.statusTone}`}
                      >
                        {faculty.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <FacultyRowActions
                        faculty={faculty}
                        institutions={institutionOptions}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[12px] text-slate-500">
                    No faculties have been created yet.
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
                ? facultyPageHref(filters, pagination.currentPage - 1)
                : facultyPageHref(filters, pagination.currentPage)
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
                href={facultyPageHref(filters, item)}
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
                ? facultyPageHref(filters, pagination.currentPage + 1)
                : facultyPageHref(filters, pagination.currentPage)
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



