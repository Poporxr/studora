import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Info,
  Layers3,
  MoreVertical,
  PenLine,
  Plus,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";

import {
  EnrollmentStatus,
  ResourceStatus,
  ResourceType,
  SubmissionStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";

export const revalidate = 120;

const recentResourceLimit = 4;

type CourseStatus = "Active" | "Inactive";

type CourseDetail = {
  id: string;
  code: string;
  title: string;
  department: string;
  faculty: string;
  level: string;
  semester: string;
  status: CourseStatus;
  lecturer: string;
  students: string;
  resources: string;
  downloads: string;
  pendingReviews: string;
  completionRate: string;
  lastUpdated: string;
  description: string;
};

type RecentResource = {
  id: string;
  title: string;
  type: string;
  typeTone: string;
  status: string;
  statusTone: string;
  uploadedBy: string;
  date: string;
  iconTone: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const courseActions = [
  {
    label: "Edit course details",
    icon: PenLine,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Upload resource",
    icon: Upload,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Review pending uploads",
    icon: Clock3,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Open student view",
    icon: Eye,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
] as const;

const pendingSubmissionStatuses = [
  SubmissionStatus.SUBMITTED,
  SubmissionStatus.UNDER_REVIEW,
  SubmissionStatus.CHANGES_REQUESTED,
];

function normalizeCourseCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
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

function formatPercent(value: number | null | undefined) {
  return `${Math.round(value ?? 0)}%`;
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

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getResourceTypeTone(type: ResourceType) {
  if (type === ResourceType.LECTURE_NOTE || type === ResourceType.HANDOUT) {
    return "border-violet-500/18 bg-violet-500/14 text-violet-200";
  }

  if (type === ResourceType.SLIDE) {
    return "border-blue-500/18 bg-blue-500/14 text-blue-200";
  }

  if (type === ResourceType.PAST_QUESTION) {
    return "border-orange-500/18 bg-orange-500/14 text-orange-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function getResourceStatusTone(status: ResourceStatus) {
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

function getResourceIconTone(index: number) {
  const tones = [
    "border-rose-500/18 bg-rose-500/14 text-rose-300",
    "border-amber-500/18 bg-amber-500/14 text-amber-300",
    "border-blue-500/18 bg-blue-500/14 text-blue-300",
    "border-violet-500/18 bg-violet-500/14 text-violet-300",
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

function StatusChip({ status }: { status: CourseStatus }) {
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

async function getCourseDetailPageData(courseCode: string) {
  const normalizedCode = normalizeCourseCode(courseCode);
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  const previousThirtyDaysAgo = new Date(now);
  previousThirtyDaysAgo.setDate(previousThirtyDaysAgo.getDate() - 59);

  const course = await prisma.course.findFirst({
    where: {
      deletedAt: null,
      ...(isUuid(courseCode)
        ? { id: courseCode }
        : { code: normalizedCode.toUpperCase() }),
    },
    include: {
      department: { select: { name: true } },
      faculty: { select: { name: true } },
      level: { select: { name: true } },
    },
  });

  if (!course) {
    return null;
  }

  const [
    totalResources,
    currentResources,
    previousResources,
    downloadAggregate,
    currentDownloads,
    previousDownloads,
    pendingReviews,
    currentPendingReviews,
    previousPendingReviews,
    activeStudents,
    currentStudents,
    previousStudents,
    progressAggregate,
    recentResources,
  ] = await Promise.all([
    prisma.resource.count({
      where: { courseId: course.id, deletedAt: null },
    }),
    prisma.resource.count({
      where: {
        courseId: course.id,
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.resource.count({
      where: {
        courseId: course.id,
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.resource.aggregate({
      where: { courseId: course.id, deletedAt: null },
      _sum: { downloadCount: true },
    }),
    prisma.resourceDownload.count({
      where: {
        resource: { courseId: course.id, deletedAt: null },
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.resourceDownload.count({
      where: {
        resource: { courseId: course.id, deletedAt: null },
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        courseId: course.id,
        deletedAt: null,
        status: { in: pendingSubmissionStatuses },
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        courseId: course.id,
        deletedAt: null,
        createdAt: { gte: thirtyDaysAgo },
        status: { in: pendingSubmissionStatuses },
      },
    }),
    prisma.resourceSubmission.count({
      where: {
        courseId: course.id,
        deletedAt: null,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
        status: { in: pendingSubmissionStatuses },
      },
    }),
    prisma.courseEnrollment.count({
      where: { courseId: course.id, status: EnrollmentStatus.ACTIVE },
    }),
    prisma.courseEnrollment.count({
      where: {
        courseId: course.id,
        status: EnrollmentStatus.ACTIVE,
        createdAt: { gte: thirtyDaysAgo },
      },
    }),
    prisma.courseEnrollment.count({
      where: {
        courseId: course.id,
        status: EnrollmentStatus.ACTIVE,
        createdAt: { gte: previousThirtyDaysAgo, lt: thirtyDaysAgo },
      },
    }),
    prisma.courseEnrollment.aggregate({
      where: { courseId: course.id, status: EnrollmentStatus.ACTIVE },
      _avg: { progressPercent: true },
    }),
    prisma.resource.findMany({
      where: { courseId: course.id, deletedAt: null },
      orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
      take: recentResourceLimit,
      include: {
        author: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    }),
  ]);

  const courseDetail: CourseDetail = {
    id: course.id,
    code: course.code,
    title: course.title,
    department: course.department?.name ?? "Unassigned Department",
    faculty: course.faculty?.name ?? "Unassigned Faculty",
    level: course.level?.name ?? "Unassigned Level",
    semester: formatSemester(course.semester),
    status: course.isActive ? "Active" : "Inactive",
    lecturer: "Not assigned",
    students: formatNumber(activeStudents),
    resources: formatNumber(totalResources),
    downloads: formatNumber(downloadAggregate._sum.downloadCount ?? 0),
    pendingReviews: formatNumber(pendingReviews),
    completionRate: formatPercent(progressAggregate._avg.progressPercent),
    lastUpdated: dateFormatter.format(course.updatedAt),
    description:
      course.description ??
      "No course description has been added yet. Add one from course settings to give admins more context.",
  };

  return {
    course: courseDetail,
    latestResources: recentResources.map((resource, index): RecentResource => ({
      id: resource.id,
      title: resource.title,
      type: resource.type ? formatEnumLabel(resource.type) : "Post",
      typeTone: resource.type ? getResourceTypeTone(resource.type) : "border-slate-500/18 bg-slate-500/10 text-slate-300",
      status: formatEnumLabel(resource.status),
      statusTone: getResourceStatusTone(resource.status),
      uploadedBy: formatUserName(resource.author),
      date: dateFormatter.format(resource.updatedAt),
      iconTone: getResourceIconTone(index),
    })),
    kpis: [
      {
        label: "Total Resources",
        value: courseDetail.resources,
        delta: formatDelta(currentResources, previousResources),
        sub: "vs last month",
        icon: FileText,
        iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Downloads",
        value: courseDetail.downloads,
        delta: formatDelta(currentDownloads, previousDownloads),
        sub: "resource pulls",
        icon: Download,
        iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
      {
        label: "Pending Review",
        value: courseDetail.pendingReviews,
        delta: formatDelta(currentPendingReviews, previousPendingReviews),
        sub: "needs action",
        icon: Clock3,
        iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Students",
        value: courseDetail.students,
        delta: formatDelta(currentStudents, previousStudents),
        sub: "enrolled",
        icon: Users,
        iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Completion",
        value: courseDetail.completionRate,
        delta: "0",
        sub: "course progress",
        icon: CheckCircle2,
        iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
      },
    ],
  };
}

export default async function AdminCourseDetailPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const pageData = await getCourseDetailPageData(courseCode);

  if (!pageData) {
    notFound();
  }

  const { course, latestResources, kpis } = pageData;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <AdminBackButton
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
        >
          Back to courses
        </AdminBackButton>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/admin/resources?course=${course.code}`}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
          >
            <Eye size={14} />
            View Resources
          </Link>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            Add Resource
          </button>
          <button className="inline-flex h-10 w-10 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0b1120] text-slate-300 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <MoreVertical size={15} />
          </button>
        </div>
      </div>

      <section className="rounded-[22px] border border-[#1c2740] bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.18),transparent_26%),linear-gradient(180deg,#10172b_0%,#0d1326_100%)] p-4 shadow-[0_18px_44px_rgba(0,0,0,0.2)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[34px] font-semibold leading-none tracking-[-0.06em] text-slate-50 sm:text-[42px]">
                  {course.code}
                </h1>
                <StatusChip status={course.status} />
              </div>
              <p className="mt-2 text-[17px] font-medium tracking-[-0.03em] text-slate-200 sm:text-[20px]">
                {course.title}
              </p>
              <p className="mt-2 max-w-3xl text-[12.5px] leading-6 text-slate-400">
                {course.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <InfoChip
                  icon={Layers3}
                  label="Department"
                  value={course.department}
                />
                <InfoChip
                  icon={GraduationCap}
                  label="Level"
                  value={course.level}
                />
                <InfoChip
                  icon={CalendarDays}
                  label="Updated"
                  value={course.lastUpdated}
                />
                <InfoChip
                  icon={ShieldCheck}
                  label="Faculty"
                  value={course.faculty}
                />
              </div>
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
              Course Details
            </h2>
          </div>
          <div className="grid gap-3 px-4 py-4 sm:grid-cols-2">
            {[
              ["Course Code", course.code],
              ["Course Title", course.title],
              ["Department", course.department],
              ["Faculty", course.faculty],
              ["Level", course.level],
              ["Semester", course.semester],
              ["Lead Lecturer", course.lecturer],
              ["Last Updated", course.lastUpdated],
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
              Course Actions
            </h2>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2.5 p-3">
            {courseActions.map((action) => {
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
              Recent Resource Uploads
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Latest materials attached to this course.
            </p>
          </div>
          <Link
            href={`/admin/resources?course=${course.code}`}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-violet-300 transition hover:text-violet-200"
          >
            View all resources
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="p-3.5">
          <div className="no-scrollbar overflow-x-auto rounded-[12px] border border-[#1a2238] bg-[#111935]">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr>
                  {["Title", "Type", "Status", "Uploaded By", "Date", ""].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="border-b border-[#1a2238] px-3.5 py-2.5 text-left text-[10px] uppercase tracking-[0.08em] text-[#2d4060]"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {latestResources.length > 0 ? (
                  latestResources.map((resource) => (
                    <tr
                      key={resource.id}
                      className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-0"
                    >
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border ${resource.iconTone}`}
                          >
                            <FileText size={12} />
                          </div>
                          <span className="line-clamp-1 max-w-[260px] text-[12px] font-medium text-slate-100">
                            {resource.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${resource.typeTone}`}
                        >
                          {resource.type}
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${resource.statusTone}`}
                        >
                          {resource.status}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-[12px] text-slate-400">
                        {resource.uploadedBy}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                        {resource.date}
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
                    <td
                      colSpan={6}
                      className="px-3.5 py-8 text-center text-[12px] text-slate-500"
                    >
                      No resources have been attached to this course yet.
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


