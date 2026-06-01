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
import { AdminRowActions } from "../_components/AdminRowActions";
import { AddDepartmentModal } from "../_components/departments/AddDepartmentModal";

export const revalidate = 120;

const adminTablePageSize = 12;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function departmentHref(id: string) {
  return `/admin/departments/${id}`;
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

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function departmentPageHref(
  facultyId: string | null,
  searchQuery: string | null,
  page: number,
) {
  const params = new URLSearchParams();

  if (facultyId) {
    params.set("faculty", facultyId);
  }

  if (searchQuery) {
    params.set("q", searchQuery);
  }

  if (page > 1) {
    params.set("page", page.toString());
  }

  const query = params.toString();

  return query ? `/admin/departments?${query}` : "/admin/departments";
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

function getStatusTone(isActive: boolean) {
  return isActive
    ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
    : "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getAvatarTone(index: number) {
  const tones = [
    "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
    "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
    "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
    "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#e2e8f0,#f59e0b)] text-slate-900",
  ];

  return tones[index % tones.length];
}

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

async function getAdminDepartmentsPageData({
  facultyId,
  page,
  searchQuery,
}: {
  facultyId: string | null;
  page: number;
  searchQuery: string | null;
}) {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const thirtyDaysAgo = addDays(today, -29);
  const previousThirtyDaysAgo = addDays(today, -59);
  const selectedFacultyId = facultyId?.trim() || null;
  const normalizedQuery = searchQuery?.trim() || null;
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const departmentWhere: Prisma.DepartmentWhereInput = {
    deletedAt: null,
    ...(selectedFacultyId ? { facultyId: selectedFacultyId } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { code: { contains: normalizedQuery.toUpperCase() } },
            { name: { contains: normalizedQuery, mode: "insensitive" } },
            {
              faculty: {
                name: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
          ],
        }
      : {}),
  };

  const [
    departments,
    filteredDepartments,
    facultyOptions,
    totalDepartments,
    currentDepartments,
    previousDepartments,
    totalCourses,
    currentCourses,
    previousCourses,
    totalStudents,
    currentStudents,
    previousStudents,
    totalResources,
    currentResources,
    previousResources,
    inactiveDepartments,
  ] = await Promise.all([
    prisma.department.findMany({
      where: departmentWhere,
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      skip,
      take: adminTablePageSize,
      include: {
        faculty: { select: { code: true, name: true } },
        _count: {
          select: {
            courses: { where: { deletedAt: null } },
            studentProfiles: true,
          },
        },
        courses: {
          where: { deletedAt: null },
          select: { id: true },
        },
      },
    }),
    prisma.department.count({ where: departmentWhere }),
    prisma.faculty.findMany({
      where: { deletedAt: null, isActive: true },
      select: {
        id: true,
        name: true,
        universityId: true,
        university: { select: { name: true, shortName: true } },
      },
      orderBy: [{ university: { name: "asc" } }, { name: "asc" }],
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
    prisma.studentProfile.count({ where: { departmentId: { not: null } } }),
    prisma.studentProfile.count({
      where: {
        departmentId: { not: null },
        createdAt: { gte: thirtyDaysAgo, lt: tomorrow },
      },
    }),
    prisma.studentProfile.count({
      where: {
        departmentId: { not: null },
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.resource.count({ where: { deletedAt: null, course: { departmentId: { not: null } } } }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo, lt: tomorrow },
        course: { departmentId: { not: null } },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        course: { departmentId: { not: null } },
      },
    }),
    prisma.department.count({ where: { deletedAt: null, isActive: false } }),
  ]);

  const courseIdToDepartmentId = new Map<string, string>();
  for (const department of departments) {
    for (const course of department.courses) {
      courseIdToDepartmentId.set(course.id, department.id);
    }
  }

  const resourceCountsByCourse =
    courseIdToDepartmentId.size > 0
      ? await prisma.resource.groupBy({
          by: ["courseId"],
          where: {
            deletedAt: null,
            courseId: { in: Array.from(courseIdToDepartmentId.keys()) },
          },
          _count: { _all: true },
        })
      : [];

  const resourceCountsByDepartment = new Map<string, number>();
  for (const resourceCount of resourceCountsByCourse) {
    if (!resourceCount.courseId) {
      continue;
    }

    const departmentId = courseIdToDepartmentId.get(resourceCount.courseId);
    if (!departmentId) {
      continue;
    }

    resourceCountsByDepartment.set(
      departmentId,
      (resourceCountsByDepartment.get(departmentId) ?? 0) +
        resourceCount._count._all,
    );
  }

  return {
    facultyOptions: facultyOptions.map((faculty) => ({
      id: faculty.id,
      label: faculty.name,
      universityId: faculty.universityId,
      universityLabel: faculty.university.shortName ?? faculty.university.name,
    })),
    pagination: {
      currentPage,
      hasNextPage: currentPage * adminTablePageSize < filteredDepartments,
      hasPreviousPage: currentPage > 1,
      totalPages: Math.max(
        1,
        Math.ceil(filteredDepartments / adminTablePageSize),
      ),
    },
    searchQuery: normalizedQuery,
    selectedFacultyId,
    stats: [
      {
        label: "Departments",
        value: formatNumber(totalDepartments),
        delta: `${formatNumber(currentDepartments)} new`,
        up: currentDepartments >= previousDepartments,
        sub: "academic units",
        icon: Building2,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Courses",
        value: formatNumber(totalCourses),
        delta: formatPercentDelta(currentCourses, previousCourses),
        up: currentCourses >= previousCourses,
        sub: "mapped courses",
        icon: BookOpen,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Students",
        value: formatNumber(totalStudents),
        delta: formatPercentDelta(currentStudents, previousStudents),
        up: currentStudents >= previousStudents,
        sub: "department spread",
        icon: Users,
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
        value: formatNumber(inactiveDepartments),
        delta: `${formatNumber(inactiveDepartments)} inactive`,
        up: inactiveDepartments === 0,
        sub: "metadata gaps",
        icon: GraduationCap,
        iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      },
    ],
    departments: departments.map((department, index) => ({
      id: department.id,
      code: department.code,
      name: department.name,
      faculty: department.faculty.name,
      head: "Not assigned",
      courses: formatNumber(department._count.courses),
      students: formatNumber(department._count.studentProfiles),
      resources: formatNumber(resourceCountsByDepartment.get(department.id) ?? 0),
      updated: dateFormatter.format(department.updatedAt),
      status: department.isActive ? "Active" : "Inactive",
      statusTone: getStatusTone(department.isActive),
      avatarTone: getAvatarTone(index),
    })),
  };
}

export default async function AdminDepartmentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    faculty?: string | string[];
    page?: string | string[];
    q?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const {
    stats,
    departments,
    facultyOptions,
    pagination,
    searchQuery,
    selectedFacultyId,
  } = await getAdminDepartmentsPageData({
      facultyId: getSearchParamValue(query.faculty),
    page: getSearchParamNumber(query.page),
    searchQuery: getSearchParamValue(query.q),
  });
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Departments
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            {selectedFacultyId
              ? "Showing departments mapped to the selected faculty."
              : "Manage academic departments, course ownership, and faculty mapping."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Departments
          </button>
          <AddDepartmentModal faculties={facultyOptions} />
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
              action="/admin/departments"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {selectedFacultyId ? (
                <input
                  type="hidden"
                  name="faculty"
                  value={selectedFacultyId}
                />
              ) : null}
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                name="q"
                defaultValue={searchQuery ?? ""}
                placeholder="Search departments..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <SelectFilter label="All Faculties" />
              <SelectFilter label="All Status" />
              <SelectFilter label="All Heads" />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Department
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Code
                </th>
                <th className="w-[20%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculty
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Courses
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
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
              {departments.length > 0 ? (
                departments.map((department) => (
                  <tr
                    key={department.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${department.avatarTone}`}
                        >
                          {department.code}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {department.name}
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            Updated {department.updated}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-violet-200">
                        {department.code}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex max-w-full items-center truncate rounded-full border border-sky-500/18 bg-sky-500/14 px-2.5 py-0.5 text-[10.5px] text-sky-200">
                        {department.faculty}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {department.courses}
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {department.resources}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${department.statusTone}`}
                      >
                        {department.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <AdminRowActions
                        ariaLabel={`Open actions for ${department.name}`}
                        actions={[
                          {
                            label: "View department",
                            href: departmentHref(department.id),
                          },
                          { label: "Edit department" },
                          { label: "Manage courses" },
                          { label: "Archive department", tone: "danger" },
                        ]}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[12px] text-slate-500">
                    No departments have been created yet.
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
                ? departmentPageHref(
                    selectedFacultyId,
                    searchQuery,
                    pagination.currentPage - 1,
                  )
                : departmentPageHref(
                    selectedFacultyId,
                    searchQuery,
                    pagination.currentPage,
                  )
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
                href={departmentPageHref(selectedFacultyId, searchQuery, item)}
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
                ? departmentPageHref(
                    selectedFacultyId,
                    searchQuery,
                    pagination.currentPage + 1,
                  )
                : departmentPageHref(
                    selectedFacultyId,
                    searchQuery,
                    pagination.currentPage,
                  )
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



