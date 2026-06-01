import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  Info,
  Layers3,
  MoreVertical,
  PenLine,
  Plus,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";

import { ResourceStatus, SubmissionStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";

export const revalidate = 120;

const adminTablePageSize = 12;

type DepartmentStatus = "Active" | "Inactive";

type DepartmentDetail = {
  id: string;
  code: string;
  name: string;
  faculty: string;
  head: string;
  status: DepartmentStatus;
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

type RecentCourse = {
  id: string;
  code: string;
  title: string;
  level: string;
  semester: string;
  resources: string;
  status: DepartmentStatus;
  updated: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const departmentActions = [
  {
    label: "Edit department details",
    icon: PenLine,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Add course",
    icon: Plus,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Review course metadata",
    icon: Clock3,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Open student view",
    icon: Eye,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
] as const;

function normalizeDepartmentCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function normalizeCourseCode(value: string) {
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

function getCompletionRate({
  activeCourses,
  totalCourses,
  approvedResources,
  totalResources,
}: {
  activeCourses: number;
  totalCourses: number;
  approvedResources: number;
  totalResources: number;
}) {
  if (totalCourses === 0 && totalResources === 0) {
    return 0;
  }

  const courseHealth = totalCourses > 0 ? activeCourses / totalCourses : 1;
  const resourceHealth = totalResources > 0 ? approvedResources / totalResources : 1;

  return Math.round(((courseHealth + resourceHealth) / 2) * 100);
}

function StatusChip({ status }: { status: DepartmentStatus }) {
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

async function getDepartmentDetailPageData(departmentCode: string) {
  const normalizedCode = normalizeDepartmentCode(departmentCode);
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const previousThirtyDaysAgo = new Date(now);
  previousThirtyDaysAgo.setDate(previousThirtyDaysAgo.getDate() - 59);

  const department = await prisma.department.findFirst({
    where: {
      deletedAt: null,
      ...(isUuid(departmentCode)
        ? { id: departmentCode }
        : { code: normalizedCode }),
    },
    include: {
      faculty: { select: { name: true } },
      courses: {
        where: { deletedAt: null },
        orderBy: [{ updatedAt: "desc" }, { code: "asc" }],
        take: adminTablePageSize,
        include: {
          level: { select: { name: true } },
          _count: {
            select: {
              resources: { where: { deletedAt: null } },
            },
          },
        },
      },
    },
  });

  if (!department) {
    return null;
  }

  const [
    totalCourses,
    activeCourses,
    currentCourses,
    previousCourses,
    totalStudents,
    currentStudents,
    previousStudents,
    totalResources,
    approvedResources,
    currentResources,
    previousResources,
    downloadAggregate,
    pendingReviews,
    currentPendingReviews,
    previousPendingReviews,
  ] = await Promise.all([
    prisma.course.count({
      where: { departmentId: department.id, deletedAt: null },
    }),
    prisma.course.count({
      where: { departmentId: department.id, deletedAt: null, isActive: true },
    }),
    prisma.course.count({
      where: {
        departmentId: department.id,
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.course.count({
      where: {
        departmentId: department.id,
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.studentProfile.count({
      where: { departmentId: department.id },
    }),
    prisma.studentProfile.count({
      where: {
        departmentId: department.id,
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.studentProfile.count({
      where: {
        departmentId: department.id,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.resource.count({
      where: { deletedAt: null, course: { departmentId: department.id } },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        status: ResourceStatus.APPROVED,
        course: { departmentId: department.id },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo },
        course: { departmentId: department.id },
      },
    }),
    prisma.resource.count({
      where: {
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        course: { departmentId: department.id },
      },
    }),
    prisma.resource.aggregate({
      where: { deletedAt: null, course: { departmentId: department.id } },
      _sum: { downloadCount: true },
    }),
    prisma.resourceSubmission.count({
      where: {
        deletedAt: null,
        course: { departmentId: department.id },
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
        course: { departmentId: department.id },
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
        course: { departmentId: department.id },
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

  const completionRate = getCompletionRate({
    activeCourses,
    totalCourses,
    approvedResources,
    totalResources,
  });

  const departmentDetail: DepartmentDetail = {
    id: department.id,
    code: department.code,
    name: department.name,
    faculty: department.faculty.name,
    head: "Not assigned",
    status: department.isActive ? "Active" : "Inactive",
    courses: formatNumber(totalCourses),
    activeCourses: formatNumber(activeCourses),
    students: formatNumber(totalStudents),
    resources: formatNumber(totalResources),
    downloads: formatNumber(downloadAggregate._sum.downloadCount ?? 0),
    pendingReviews: formatNumber(pendingReviews),
    completionRate: `${completionRate}%`,
    lastUpdated: dateFormatter.format(department.updatedAt),
    description:
      department.description ??
      "No department description has been added yet. Add one from department settings to give admins more context.",
  };

  const recentCourses: RecentCourse[] = department.courses.map((course) => ({
    id: course.id,
    code: course.code,
    title: course.title,
    level: course.level?.name ?? "Unassigned Level",
    semester: formatSemester(course.semester),
    resources: formatNumber(course._count.resources),
    status: course.isActive ? "Active" : "Inactive",
    updated: dateFormatter.format(course.updatedAt),
  }));

  return {
    department: departmentDetail,
    recentCourses,
    kpis: [
      {
        label: "Total Courses",
        value: departmentDetail.courses,
        delta: formatDelta(currentCourses, previousCourses),
        sub: "mapped courses",
        icon: BookOpen,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Students",
        value: departmentDetail.students,
        delta: formatDelta(currentStudents, previousStudents),
        sub: "department spread",
        icon: Users,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Resources",
        value: departmentDetail.resources,
        delta: formatDelta(currentResources, previousResources),
        sub: "attached materials",
        icon: FileText,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Pending Review",
        value: departmentDetail.pendingReviews,
        delta: formatDelta(currentPendingReviews, previousPendingReviews),
        sub: "needs action",
        icon: Clock3,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Completion",
        value: departmentDetail.completionRate,
        delta: `${formatNumber(approvedResources)} approved`,
        sub: "metadata health",
        icon: CheckCircle2,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
      },
    ],
  };
}

export default async function AdminDepartmentDetailPage({
  params,
}: {
  params: Promise<{ departmentCode: string }>;
}) {
  const { departmentCode } = await params;
  const pageData = await getDepartmentDetailPageData(departmentCode);

  if (!pageData) {
    notFound();
  }

  const { department, recentCourses, kpis } = pageData;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <AdminBackButton
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
        >
          Back to departments
        </AdminBackButton>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/admin/courses?department=${department.code}`}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
          >
            <Eye size={14} />
            View Courses
          </Link>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            Add Course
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
                {department.code}
              </h1>
              <StatusChip status={department.status} />
            </div>
            <p className="mt-2 text-[17px] font-medium tracking-[-0.03em] text-slate-200 sm:text-[20px]">
              {department.name}
            </p>
            <p className="mt-2 max-w-3xl text-[12.5px] leading-6 text-slate-400">
              {department.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <InfoChip
                icon={ShieldCheck}
                label="Faculty"
                value={department.faculty}
              />
              <InfoChip icon={Users} label="Head" value={department.head} />
              <InfoChip
                icon={BookOpen}
                label="Courses"
                value={department.courses}
              />
              <InfoChip
                icon={CalendarDays}
                label="Updated"
                value={department.lastUpdated}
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
              Department Details
            </h2>
          </div>
          <div className="grid gap-3 px-4 py-4 sm:grid-cols-2">
            {[
              ["Department Code", department.code],
              ["Department Name", department.name],
              ["Faculty", department.faculty],
              ["Department Head", department.head],
              ["Total Courses", department.courses],
              ["Active Courses", department.activeCourses],
              ["Students", department.students],
              ["Last Updated", department.lastUpdated],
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
              Department Actions
            </h2>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2.5 p-3">
            {departmentActions.map((action) => {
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
              Recent Courses
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Latest courses mapped to this department.
            </p>
          </div>
          <Link
            href={`/admin/courses?department=${department.code}`}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-violet-300 transition hover:text-violet-200"
          >
            View all courses
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="p-3.5">
          <div className="no-scrollbar overflow-x-auto rounded-[12px] border border-[#1a2238] bg-[#111935]">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr>
                  {[
                    "Course",
                    "Code",
                    "Level",
                    "Semester",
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
                {recentCourses.length > 0 ? (
                  recentCourses.map((course) => (
                    <tr
                      key={course.id}
                      className="border-b border-[#1a2238] transition last:border-0 hover:bg-white/[0.015]"
                    >
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-violet-500/18 bg-violet-500/14 text-violet-300">
                            <Layers3 size={12} />
                          </div>
                          <span className="line-clamp-1 max-w-[260px] text-[12px] font-medium text-slate-100">
                            {course.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-3">
                        <Link
                          href={`/admin/courses/${normalizeCourseCode(course.code)}`}
                          className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-200 transition hover:border-violet-400/35 hover:text-violet-100"
                        >
                          {course.code}
                        </Link>
                      </td>
                      <td className="px-3.5 py-3 text-[12px] text-slate-400">
                        {course.level}
                      </td>
                      <td className="px-3.5 py-3 text-[12px] text-slate-400">
                        {course.semester}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                        {course.resources}
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusChip status={course.status} />
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                        {course.updated}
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
                      No courses have been mapped to this department yet.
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


