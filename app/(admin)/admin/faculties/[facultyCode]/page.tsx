import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  GraduationCap,
  Info,
  MoreVertical,
  PenLine,
  Plus,
  ShieldCheck,
  Upload,
} from "lucide-react";

import { ResourceStatus, SubmissionStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";

export const revalidate = 120;

const adminTablePageSize = 12;

type FacultyStatus = "Active" | "Inactive";

type FacultyDetail = {
  id: string;
  code: string;
  name: string;
  dean: string;
  status: FacultyStatus;
  departments: string;
  activeDepartments: string;
  courses: string;
  activeCourses: string;
  students: string;
  resources: string;
  downloads: string;
  pendingReviews: string;
  completionRate: string;
  lastUpdated: string;
  description: string;
};

type RecentDepartment = {
  id: string;
  code: string;
  name: string;
  head: string;
  courses: string;
  resources: string;
  status: FacultyStatus;
  updated: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const facultyActions = [
  {
    label: "Edit faculty details",
    icon: PenLine,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Add department",
    icon: Plus,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Review faculty records",
    icon: Clock3,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Open student view",
    icon: Eye,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
] as const;

function normalizeFacultyCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function normalizeDepartmentCode(value: string) {
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDelta(current: number, previous: number) {
  const difference = current - previous;

  if (difference === 0) {
    return "0";
  }

  return `${difference > 0 ? "+" : ""}${formatNumber(difference)}`;
}

function getCompletionRate({
  activeDepartments,
  totalDepartments,
  approvedResources,
  totalResources,
}: {
  activeDepartments: number;
  totalDepartments: number;
  approvedResources: number;
  totalResources: number;
}) {
  if (totalDepartments === 0 && totalResources === 0) {
    return 0;
  }

  const departmentHealth =
    totalDepartments > 0 ? activeDepartments / totalDepartments : 1;
  const resourceHealth = totalResources > 0 ? approvedResources / totalResources : 1;

  return Math.round(((departmentHealth + resourceHealth) / 2) * 100);
}

function StatusChip({ status }: { status: FacultyStatus }) {
  const tone =
    status === "Active"
      ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
      : "border-slate-500/18 bg-slate-500/10 text-slate-300";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[11px] font-medium ${tone}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function InfoChip({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-3 py-2 text-[11px] text-slate-400">
      <Icon className="h-3.5 w-3.5 text-slate-500" strokeWidth={2} />
      {label}
      <span className="font-medium text-slate-100">{value}</span>
    </span>
  );
}

async function getFacultyDetailPageData(facultyCode: string) {
  const normalizedCode = normalizeFacultyCode(facultyCode);
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const previousThirtyDaysAgo = new Date(now);
  previousThirtyDaysAgo.setDate(previousThirtyDaysAgo.getDate() - 59);

  const faculty = await prisma.faculty.findFirst({
    where: {
      deletedAt: null,
      ...(isUuid(facultyCode) ? { id: facultyCode } : { code: normalizedCode }),
    },
    include: {
      departments: {
        where: { deletedAt: null },
        orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
        take: adminTablePageSize,
        include: {
          _count: {
            select: {
              courses: { where: { deletedAt: null } },
            },
          },
          courses: {
            where: { deletedAt: null },
            select: { id: true },
          },
        },
      },
    },
  });

  if (!faculty) {
    return null;
  }

  const [
    totalDepartments,
    activeDepartments,
    currentDepartments,
    previousDepartments,
    totalCourses,
    activeCourses,
    currentCourses,
    previousCourses,
    totalStudents,
    totalResources,
    approvedResources,
    currentResources,
    previousResources,
    downloadAggregate,
    pendingReviews,
    currentPendingReviews,
    previousPendingReviews,
  ] = await Promise.all([
    prisma.department.count({
      where: { facultyId: faculty.id, deletedAt: null },
    }),
    prisma.department.count({
      where: { facultyId: faculty.id, deletedAt: null, isActive: true },
    }),
    prisma.department.count({
      where: {
        facultyId: faculty.id,
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.department.count({
      where: {
        facultyId: faculty.id,
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.course.count({
      where: { facultyId: faculty.id, deletedAt: null },
    }),
    prisma.course.count({
      where: { facultyId: faculty.id, deletedAt: null, isActive: true },
    }),
    prisma.course.count({
      where: {
        facultyId: faculty.id,
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.course.count({
      where: {
        facultyId: faculty.id,
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.studentProfile.count({
      where: { facultyId: faculty.id },
    }),
    prisma.resource.count({
      where: { deletedAt: null, course: { facultyId: faculty.id } },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        status: ResourceStatus.APPROVED,
        course: { facultyId: faculty.id },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo },
        course: { facultyId: faculty.id },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        course: { facultyId: faculty.id },
      },
    }),
    prisma.resource.aggregate({
      where: { deletedAt: null, course: { facultyId: faculty.id } },
      _sum: { downloadCount: true },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        course: { facultyId: faculty.id },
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
        createdAt: { gte: thirtyDaysAgo },
        course: { facultyId: faculty.id },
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
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        course: { facultyId: faculty.id },
        status: {
          in: [
            SubmissionStatus.SUBMITTED,
            SubmissionStatus.UNDER_REVIEW,
            SubmissionStatus.CHANGES_REQUESTED,
          ],
        },
      },
    }),
  ]);

  const courseIdToDepartmentId = new Map<string, string>();
  for (const department of faculty.departments) {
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

  const completionRate = getCompletionRate({
    activeDepartments,
    totalDepartments,
    approvedResources,
    totalResources,
  });

  const facultyDetail: FacultyDetail = {
    id: faculty.id,
    code: faculty.code,
    name: faculty.name,
    dean: "Not assigned",
    status: faculty.isActive ? "Active" : "Inactive",
    departments: formatNumber(totalDepartments),
    activeDepartments: formatNumber(activeDepartments),
    courses: formatNumber(totalCourses),
    activeCourses: formatNumber(activeCourses),
    students: formatNumber(totalStudents),
    resources: formatNumber(totalResources),
    downloads: formatNumber(downloadAggregate._sum.downloadCount ?? 0),
    pendingReviews: formatNumber(pendingReviews),
    completionRate: `${completionRate}%`,
    lastUpdated: dateFormatter.format(faculty.updatedAt),
    description:
      faculty.description ??
      "No faculty description has been added yet. Add one from faculty settings to give admins more context.",
  };

  const recentDepartments: RecentDepartment[] = faculty.departments.map(
    (department) => ({
      id: department.id,
      code: department.code,
      name: department.name,
      head: "Not assigned",
      courses: formatNumber(department._count.courses),
      resources: formatNumber(resourceCountsByDepartment.get(department.id) ?? 0),
      status: department.isActive ? "Active" : "Inactive",
      updated: dateFormatter.format(department.updatedAt),
    }),
  );

  return {
    faculty: facultyDetail,
    recentDepartments,
    kpis: [
      {
        label: "Departments",
        value: facultyDetail.departments,
        delta: formatDelta(currentDepartments, previousDepartments),
        sub: "academic units",
        icon: GraduationCap,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Courses",
        value: facultyDetail.courses,
        delta: formatDelta(currentCourses, previousCourses),
        sub: "mapped courses",
        icon: BookOpen,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Resources",
        value: facultyDetail.resources,
        delta: formatDelta(currentResources, previousResources),
        sub: "attached materials",
        icon: FileText,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Pending Review",
        value: facultyDetail.pendingReviews,
        delta: formatDelta(currentPendingReviews, previousPendingReviews),
        sub: "needs action",
        icon: Clock3,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Completion",
        value: facultyDetail.completionRate,
        delta: `${formatNumber(approvedResources)} approved`,
        sub: "faculty health",
        icon: CheckCircle2,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
      },
    ],
  };
}

export default async function AdminFacultyDetailPage({
  params,
}: {
  params: Promise<{ facultyCode: string }>;
}) {
  const { facultyCode } = await params;
  const pageData = await getFacultyDetailPageData(facultyCode);

  if (!pageData) {
    notFound();
  }

  const { faculty, recentDepartments, kpis } = pageData;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <AdminBackButton
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
        >
          Back to faculties
        </AdminBackButton>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/admin/departments?faculty=${faculty.code}`}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
          >
            <Eye size={14} />
            View Departments
          </Link>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            Add Department
          </button>
          <button className="inline-flex h-10 w-10 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0b1120] text-slate-300 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <MoreVertical size={15} />
          </button>
        </div>
      </div>

      <section className="rounded-[22px] border border-[#1c2740] bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.18),transparent_26%),linear-gradient(180deg,#10172b_0%,#0d1326_100%)] p-4 shadow-[0_18px_44px_rgba(0,0,0,0.2)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[34px] font-semibold leading-none tracking-[-0.06em] text-slate-50 sm:text-[42px]">
                {faculty.code}
              </h1>
              <StatusChip status={faculty.status} />
            </div>
            <p className="mt-2 text-[17px] font-medium tracking-[-0.03em] text-slate-200 sm:text-[20px]">
              {faculty.name}
            </p>
            <p className="mt-2 max-w-3xl text-[12.5px] leading-6 text-slate-400">
              {faculty.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <InfoChip icon={ShieldCheck} label="Dean" value={faculty.dean} />
              <InfoChip
                icon={Building2}
                label="Departments"
                value={faculty.departments}
              />
              <InfoChip icon={BookOpen} label="Courses" value={faculty.courses} />
              <InfoChip
                icon={CalendarDays}
                label="Updated"
                value={faculty.lastUpdated}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((stat) => (
          <article
            key={stat.label}
            className="group relative overflow-hidden rounded-[16px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)] transition hover:border-violet-400/20"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                {stat.label}
              </p>
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border ${stat.iconBg}`}
              >
                <stat.icon className="h-3.5 w-3.5" strokeWidth={2} />
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <h3 className="text-[24px] font-semibold leading-none tracking-[-0.05em] text-slate-50">
                {stat.value}
              </h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  stat.delta.startsWith("-")
                    ? "bg-rose-500/10 text-rose-300"
                    : "bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {stat.delta}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">{stat.sub}</p>
          </article>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
          <div className="flex items-center gap-2 border-b border-[#1a2238] px-4 py-3.5">
            <Info className="h-4 w-4 text-violet-300" />
            <h2 className="text-[14px] font-bold text-slate-50">
              Faculty Details
            </h2>
          </div>
          <div className="grid gap-3 px-4 py-4 sm:grid-cols-2">
            {[
              ["Faculty Code", faculty.code],
              ["Faculty Name", faculty.name],
              ["Dean", faculty.dean],
              ["Total Departments", faculty.departments],
              ["Active Departments", faculty.activeDepartments],
              ["Courses", faculty.courses],
              ["Students", faculty.students],
              ["Last Updated", faculty.lastUpdated],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-[12px] border border-[#1f2942] bg-[#111935] px-3 py-3"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  {label}
                </p>
                <p className="mt-1 truncate text-[12px] font-medium text-slate-200">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
          <div className="flex items-center gap-2 border-b border-[#1a2238] px-4 py-3.5">
            <Upload className="h-4 w-4 text-violet-300" />
            <h2 className="text-[14px] font-bold text-slate-50">
              Faculty Actions
            </h2>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2.5 p-3">
            {facultyActions.map((action) => {
              const Icon = action.icon;

              return (
                <button
                  key={action.label}
                  className="flex min-h-[112px] w-full flex-col items-center justify-center gap-2 rounded-[12px] border border-[#1f2942] bg-[#111935] px-3 py-4 text-center transition hover:border-[#384979] hover:bg-[#131d3d]"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-[10px] border ${action.iconBg}`}
                  >
                    <Icon size={15} strokeWidth={2} />
                  </span>
                  <span className="max-w-[10rem] text-[11px] font-medium leading-[1.35] text-slate-400">
                    {action.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex flex-col gap-2 border-b border-[#1a2238] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[14px] font-bold text-slate-50">
              Recent Departments
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Latest departments mapped to this faculty.
            </p>
          </div>
          <Link
            href={`/admin/departments?faculty=${faculty.code}`}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-violet-300 transition hover:text-violet-200"
          >
            View all departments
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="p-3.5">
          <div className="no-scrollbar overflow-x-auto rounded-[12px] border border-[#1a2238] bg-[#111935]">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr>
                  {[
                    "Department",
                    "Code",
                    "Head",
                    "Courses",
                    "Resources",
                    "Status",
                    "Updated",
                    "",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="border-b border-[#1a2238] px-3.5 py-2.5 text-left text-[10px] uppercase tracking-[0.08em] text-[#2d4060]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentDepartments.length > 0 ? (
                  recentDepartments.map((department) => (
                    <tr
                      key={department.id}
                      className="border-b border-[#1a2238] transition last:border-0 hover:bg-white/[0.015]"
                    >
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-violet-500/18 bg-violet-500/14 text-violet-300">
                            <Building2 size={12} />
                          </div>
                          <span className="line-clamp-1 max-w-[260px] text-[12px] font-medium text-slate-100">
                            {department.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-3">
                        <Link
                          href={`/admin/departments/${normalizeDepartmentCode(department.code)}`}
                          className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-200 transition hover:border-violet-400/35 hover:text-violet-100"
                        >
                          {department.code}
                        </Link>
                      </td>
                      <td className="px-3.5 py-3 text-[12px] text-slate-400">
                        {department.head}
                      </td>
                      <td className="px-3.5 py-3 text-[12px] text-slate-400">
                        {department.courses}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                        {department.resources}
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusChip status={department.status} />
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                        {department.updated}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <button className="text-[#526987] transition hover:text-slate-300">
                          <MoreVertical size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="px-3.5 py-8 text-center text-[12px] text-slate-500">
                      No departments have been mapped to this faculty yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}


