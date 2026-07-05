import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  LibraryBig,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";

import {
  EnrollmentStatus,
  ResourceStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { CourseRowActions } from "../_components/AcademicRecordRowActions";
import { AddCourseModal } from "../_components/courses/AddCourseModal";

export const revalidate = 120;

const adminTablePageSize = 12;

type CourseFilterKey = "faculty" | "level" | "status";
type CourseFilters = Record<CourseFilterKey, string | null> & {
  department: string | null;
  page: number;
  query: string | null;
};
type CourseFilterOption = {
  key: string;
  label: string;
  value: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function courseFilterHref(
  filters: CourseFilters,
  key: CourseFilterKey,
  value: string | null,
) {
  const params = new URLSearchParams();
  const nextFilters = { ...filters, [key]: value };

  if (nextFilters.faculty) {
    params.set("faculty", nextFilters.faculty);
  }

  if (nextFilters.department) {
    params.set("department", nextFilters.department);
  }

  if (nextFilters.level) {
    params.set("level", nextFilters.level);
  }

  if (nextFilters.status) {
    params.set("status", nextFilters.status);
  }

  if (nextFilters.query) {
    params.set("q", nextFilters.query);
  }

  const query = params.toString();

  return query ? `/admin/courses?${query}` : "/admin/courses";
}

function coursePageHref(filters: CourseFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.faculty) {
    params.set("faculty", filters.faculty);
  }

  if (filters.department) {
    params.set("department", filters.department);
  }

  if (filters.level) {
    params.set("level", filters.level);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (page > 1) {
    params.set("page", page.toString());
  }

  const query = params.toString();

  return query ? `/admin/courses?${query}` : "/admin/courses";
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
  filterKey: CourseFilterKey;
  filters: CourseFilters;
  options: CourseFilterOption[];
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
              key={option.key}
              href={courseFilterHref(filters, filterKey, option.value)}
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

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toLowerCase();

  return normalized === "active" || normalized === "inactive"
    ? normalized
    : null;
}

function formatSemester(value: number | null) {
  if (!value) {
    return "Unassigned";
  }

  if (value === 1) {
    return "1st Semester";
  }

  if (value === 2) {
    return "2nd Semester";
  }

  return `Semester ${value}`;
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
    "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
    "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
    "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
  ];

  return tones[index % tones.length];
}

async function getAdminCoursesPageData({
  departmentCode,
  facultyCode,
  levelCode,
  page,
  searchQuery,
  status,
}: {
  departmentCode: string | null;
  facultyCode: string | null;
  levelCode: string | null;
  page: number;
  searchQuery: string | null;
  status: string | null;
}) {
  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const thirtyDaysAgo = addDays(today, -29);
  const previousThirtyDaysAgo = addDays(today, -59);
  const selectedDepartmentId = departmentCode?.trim() || null;
  const selectedFacultyId = facultyCode?.trim() || null;
  const selectedLevelId = levelCode?.trim() || null;
  const normalizedStatus = normalizeStatus(status);
  const normalizedQuery = searchQuery?.trim() || null;
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminTablePageSize;
  const courseWhere: Prisma.CourseWhereInput = {
    deletedAt: null,
    ...(selectedDepartmentId ? { departmentId: selectedDepartmentId } : {}),
    ...(selectedFacultyId ? { facultyId: selectedFacultyId } : {}),
    ...(selectedLevelId ? { levelId: selectedLevelId } : {}),
    ...(normalizedStatus ? { isActive: normalizedStatus === "active" } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { code: { contains: normalizedQuery.toUpperCase() } },
            { title: { contains: normalizedQuery, mode: "insensitive" } },
            { description: { contains: normalizedQuery, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [
    courses,
    filteredCourses,
    facultyOptions,
    departmentOptions,
    institutionOptions,
    levelOptions,
    totalCourses,
    currentCourses,
    previousCourses,
    totalEnrollments,
    currentEnrollments,
    previousEnrollments,
    totalResources,
    currentResources,
    previousResources,
    groupedFaculties,
    needsReview,
    currentNeedsReview,
    previousNeedsReview,
  ] = await Promise.all([
    prisma.course.findMany({
      where: courseWhere,
      orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }, { code: "asc" }],
      skip,
      take: adminTablePageSize,
      include: {
        faculty: { select: { code: true, name: true } },
        department: { select: { code: true, name: true } },
        level: { select: { name: true } },
        _count: {
          select: {
            resources: { where: { deletedAt: null } },
            enrollments: { where: { status: EnrollmentStatus.ACTIVE } },
          },
        },
      },
    }),
    prisma.course.count({ where: courseWhere }),
    prisma.faculty.findMany({
      where: { deletedAt: null, courses: { some: { deletedAt: null } } },
      select: { id: true, name: true, university: { select: { shortName: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.department.findMany({
      where: { deletedAt: null, isActive: true },
      select: {
        facultyId: true,
        id: true,
        name: true,
        universityId: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.institution.findMany({
      where: { deletedAt: null, isActive: true },
      select: { id: true, name: true, shortName: true },
      orderBy: { name: "asc" },
    }),
    prisma.academicLevel.findMany({
      where: { university: { deletedAt: null, isActive: true } },
      select: { code: true, id: true, name: true, universityId: true },
      orderBy: { rank: "asc" },
    }),
    prisma.course.count({ where: { deletedAt: null } }),
    prisma.course.count({
      where: { deletedAt: null, createdAt: { gte: thirtyDaysAgo, lt: tomorrow } },
    }),
    prisma.course.count({
      where: {
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.courseEnrollment.count({
      where: { status: EnrollmentStatus.ACTIVE },
    }),
    prisma.courseEnrollment.count({
      where: {
        status: EnrollmentStatus.ACTIVE,
        createdAt: { gte: thirtyDaysAgo, lt: tomorrow },
      },
    }),
    prisma.courseEnrollment.count({
      where: {
        status: EnrollmentStatus.ACTIVE,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.resource.count({
      where: { deletedAt: null, courseId: { not: null } },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        courseId: { not: null },
        createdAt: { gte: thirtyDaysAgo, lt: tomorrow },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        courseId: { not: null },
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.course.groupBy({
      by: ["facultyId"],
      where: { deletedAt: null, facultyId: { not: null } },
    }),
    prisma.course.count({
      where: {
        deletedAt: null,
        OR: [
          { isActive: false },
          {
            resources: {
              none: {
                deletedAt: null,
                status: ResourceStatus.APPROVED,
              },
            },
          },
        ],
      },
    }),
    prisma.course.count({
      where: {
        deletedAt: null,
        updatedAt: { gte: thirtyDaysAgo, lt: tomorrow },
        OR: [
          { isActive: false },
          {
            resources: {
              none: {
                deletedAt: null,
                status: ResourceStatus.APPROVED,
              },
            },
          },
        ],
      },
    }),
    prisma.course.count({
      where: {
        deletedAt: null,
        updatedAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        OR: [
          { isActive: false },
          {
            resources: {
              none: {
                deletedAt: null,
                status: ResourceStatus.APPROVED,
              },
            },
          },
        ],
      },
    }),
  ]);
  const courseFormFaculties = await prisma.faculty.findMany({
    where: { deletedAt: null, isActive: true },
    select: {
      id: true,
      name: true,
      universityId: true,
    },
    orderBy: { name: "asc" },
  });

  return {
    courseFormOptions: {
      departments: departmentOptions.map((department) => ({
        facultyId: department.facultyId,
        id: department.id,
        label: department.name,
        universityId: department.universityId,
      })),
      faculties: courseFormFaculties.map((faculty) => ({
        id: faculty.id,
        label: faculty.name,
        universityId: faculty.universityId,
      })),
      institutions: institutionOptions.map((institution) => ({
        id: institution.id,
        label: institution.shortName
          ? `${institution.name} (${institution.shortName})`
          : institution.name,
      })),
      levels: levelOptions.map((level) => ({
        id: level.id,
        label: level.name,
        universityId: level.universityId,
      })),
    },
    filters: {
      department: selectedDepartmentId,
      faculty: selectedFacultyId,
      level: selectedLevelId,
      page: currentPage,
      query: normalizedQuery,
      status: normalizedStatus,
    },
    pagination: {
      currentPage,
      hasNextPage: currentPage * adminTablePageSize < filteredCourses,
      hasPreviousPage: currentPage > 1,
      totalCourses: filteredCourses,
      totalPages: Math.max(1, Math.ceil(filteredCourses / adminTablePageSize)),
    },
    filterOptions: {
      faculties: [
        { key: "all-faculties", label: "All Faculties", value: null },
        ...facultyOptions.map((faculty) => ({
          key: faculty.id,
          label: faculty.university.shortName
            ? `${faculty.name} (${faculty.university.shortName})`
            : faculty.name,
          value: faculty.id,
        })),
      ],
      levels: [
        { key: "all-levels", label: "All Levels", value: null },
        ...levelOptions.map((level) => ({
          key: level.id,
          label: level.name,
          value: level.id,
        })),
      ],
      statuses: [
        { key: "all-status", label: "All Status", value: null },
        { key: "active", label: "Active", value: "active" },
        { key: "inactive", label: "Inactive", value: "inactive" },
      ],
    },
    stats: [
      {
        label: "Total Courses",
        value: formatNumber(totalCourses),
        delta: formatPercentDelta(currentCourses, previousCourses),
        up: currentCourses >= previousCourses,
        sub: "active library",
        icon: BookOpen,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Enrolled Students",
        value: formatNumber(totalEnrollments),
        delta: formatPercentDelta(currentEnrollments, previousEnrollments),
        up: currentEnrollments >= previousEnrollments,
        sub: "across courses",
        icon: Users,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Resources",
        value: formatNumber(totalResources),
        delta: formatPercentDelta(currentResources, previousResources),
        up: currentResources >= previousResources,
        sub: "attached files",
        icon: FileText,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Faculties",
        value: formatNumber(groupedFaculties.length),
        delta: "0%",
        up: true,
        sub: "course groups",
        icon: LibraryBig,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Needs Review",
        value: formatNumber(needsReview),
        delta: formatPercentDelta(currentNeedsReview, previousNeedsReview),
        up: currentNeedsReview <= previousNeedsReview,
        sub: "content gaps",
        icon: GraduationCap,
        iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
      },
    ],
    courses: courses.map((course, index) => ({
      id: course.id,
      code: course.code,
      creditUnits: course.creditUnits,
      departmentId: course.departmentId,
      description: course.description,
      facultyId: course.facultyId,
      title: course.title,
      faculty: course.faculty?.name ?? course.department?.name ?? "Unassigned",
      isActive: course.isActive,
      level: course.level?.name ?? "Unassigned Level",
      levelId: course.levelId,
      semesterValue: course.semester,
      semester: formatSemester(course.semester),
      students: formatNumber(course._count.enrollments),
      resources: formatNumber(course._count.resources),
      updated: dateFormatter.format(course.updatedAt),
      status: course.isActive ? "Active" : "Inactive",
      statusTone: getStatusTone(course.isActive),
      avatarTone: getAvatarTone(index),
      universityId: course.universityId,
    })),
  };
}

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{
    department?: string | string[];
    faculty?: string | string[];
    level?: string | string[];
    q?: string | string[];
    page?: string | string[];
    status?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const { stats, courses, courseFormOptions, filters, filterOptions, pagination } =
    await getAdminCoursesPageData({
      departmentCode: getSearchParamValue(query.department),
      facultyCode: getSearchParamValue(query.faculty),
      levelCode: getSearchParamValue(query.level),
      page: getSearchParamNumber(query.page),
      searchQuery: getSearchParamValue(query.q),
      status: getSearchParamValue(query.status),
    });
  const selectedFacultyLabel =
    filterOptions.faculties.find((option) => option.value === filters.faculty)
      ?.label ?? "All Faculties";
  const selectedLevelLabel =
    filterOptions.levels.find((option) => option.value === filters.level)
      ?.label ?? "All Levels";
  const selectedStatusLabel =
    filterOptions.statuses.find((option) => option.value === filters.status)
      ?.label ?? "All Status";
  const paginationItems = getPaginationItems(
    pagination.currentPage,
    pagination.totalPages,
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Courses
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage all course records, resources, enrollment, and content status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Courses
          </button>
          <AddCourseModal {...courseFormOptions} />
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
              action="/admin/courses"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {filters.faculty ? (
                <input type="hidden" name="faculty" value={filters.faculty} />
              ) : null}
              {filters.department ? (
                <input
                  type="hidden"
                  name="department"
                  value={filters.department}
                />
              ) : null}
              {filters.level ? (
                <input type="hidden" name="level" value={filters.level} />
              ) : null}
              {filters.status ? (
                <input type="hidden" name="status" value={filters.status} />
              ) : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search courses"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={filters.query ?? ""}
                placeholder="Search courses..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <SelectFilter
                label={selectedFacultyLabel}
                filterKey="faculty"
                filters={filters}
                options={filterOptions.faculties}
              />
              <SelectFilter
                label={selectedLevelLabel}
                filterKey="level"
                filters={filters}
                options={filterOptions.levels}
              />
              <SelectFilter
                label={selectedStatusLabel}
                filterKey="status"
                filters={filters}
                options={filterOptions.statuses}
              />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Course
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Course Code
                </th>
                <th className="w-[18%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculty
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Level
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Resources
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-4 py-3 text-center text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {courses.length > 0 ? (
                courses.map((course) => (
                  <tr
                    key={course.id}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${course.avatarTone}`}
                        >
                          {course.code.replace(/\s/g, "").slice(0, 3)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <div className="truncate text-[12.5px] font-medium text-slate-100">
                              {course.title}
                            </div>
                          </div>
                          <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                            {course.semester} - Updated {course.updated}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      <span className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-violet-200">
                        {course.code}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex max-w-full items-center truncate rounded-full border border-sky-500/18 bg-sky-500/14 px-2.5 py-0.5 text-[10.5px] text-sky-200">
                        {course.faculty}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 text-[12.5px] font-medium text-slate-100">
                      {course.level}
                    </td>

                    <td className="px-3 py-3.5 text-[12px] text-slate-400">
                      {course.resources}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${course.statusTone}`}
                      >
                        {course.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <CourseRowActions
                        course={{
                          ...course,
                          semester: course.semesterValue,
                        }}
                        departments={courseFormOptions.departments}
                        faculties={courseFormOptions.faculties}
                        levels={courseFormOptions.levels}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[12px] text-slate-500">
                    No courses have been created yet.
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
                ? coursePageHref(filters, pagination.currentPage - 1)
                : coursePageHref(filters, pagination.currentPage)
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
                href={coursePageHref(filters, item)}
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
                ? coursePageHref(filters, pagination.currentPage + 1)
                : coursePageHref(filters, pagination.currentPage)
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



