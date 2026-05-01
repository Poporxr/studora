import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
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

type DepartmentDetail = {
  code: string;
  name: string;
  faculty: string;
  head: string;
  status: "Active" | "Review" | "Draft";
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
  code: string;
  title: string;
  level: string;
  semester: string;
  resources: string;
  status: DepartmentDetail["status"];
  updated: string;
};

const departments: DepartmentDetail[] = [
  {
    code: "CSC",
    name: "Computer Science",
    faculty: "Faculty of Natural Sciences",
    head: "Dr. Sarah Johnson",
    status: "Active",
    courses: "12",
    activeCourses: "11",
    students: "4,218",
    resources: "482",
    downloads: "31,420",
    pendingReviews: "8",
    completionRate: "84%",
    lastUpdated: "Apr 29, 2026",
    description:
      "Manages computing, software engineering, data structures, systems, and applied technology courses across undergraduate levels.",
  },
  {
    code: "MAT",
    name: "Mathematics",
    faculty: "Faculty of Natural Sciences",
    head: "Prof. Alex Thompson",
    status: "Active",
    courses: "8",
    activeCourses: "8",
    students: "3,102",
    resources: "216",
    downloads: "18,940",
    pendingReviews: "3",
    completionRate: "78%",
    lastUpdated: "Apr 28, 2026",
    description:
      "Coordinates algebra, calculus, statistics, numerical methods, and mathematical foundations for science and engineering students.",
  },
  {
    code: "PHY",
    name: "Physics",
    faculty: "Faculty of Physical Sciences",
    head: "Dr. Michael Chen",
    status: "Active",
    courses: "6",
    activeCourses: "6",
    students: "2,781",
    resources: "184",
    downloads: "15,826",
    pendingReviews: "4",
    completionRate: "72%",
    lastUpdated: "Apr 26, 2026",
    description:
      "Oversees mechanics, electricity, waves, laboratory courses, and physical science learning resources.",
  },
  {
    code: "CHM",
    name: "Chemistry",
    faculty: "Faculty of Natural Sciences",
    head: "Dr. Adaeze Nwosu",
    status: "Review",
    courses: "5",
    activeCourses: "4",
    students: "1,902",
    resources: "136",
    downloads: "9,430",
    pendingReviews: "6",
    completionRate: "68%",
    lastUpdated: "Apr 24, 2026",
    description:
      "Maintains chemistry lecture, lab, and assessment resources for foundational and intermediate courses.",
  },
  {
    code: "BIO",
    name: "Biology",
    faculty: "Faculty of Life Sciences",
    head: "Dr. Fatima Ali",
    status: "Active",
    courses: "7",
    activeCourses: "7",
    students: "1,477",
    resources: "124",
    downloads: "8,980",
    pendingReviews: "2",
    completionRate: "76%",
    lastUpdated: "Apr 22, 2026",
    description:
      "Supports cell biology, ecology, genetics, physiology, and life science resource organization.",
  },
  {
    code: "CIV",
    name: "Civil Engineering",
    faculty: "Faculty of Engineering",
    head: "Engr. James Wilson",
    status: "Draft",
    courses: "4",
    activeCourses: "3",
    students: "986",
    resources: "64",
    downloads: "4,760",
    pendingReviews: "7",
    completionRate: "52%",
    lastUpdated: "Apr 19, 2026",
    description:
      "Organizes civil engineering materials covering structures, construction, design, and engineering analysis.",
  },
];

const recentCoursesByDepartment: Record<string, RecentCourse[]> = {
  CSC: [
    {
      code: "CSC 203",
      title: "Data Structures",
      level: "200 Level",
      semester: "2nd Semester",
      resources: "182",
      status: "Active",
      updated: "Apr 29, 2026",
    },
    {
      code: "CMP 201",
      title: "Computer Programming II",
      level: "200 Level",
      semester: "1st Semester",
      resources: "151",
      status: "Active",
      updated: "Apr 25, 2026",
    },
    {
      code: "CSC 301",
      title: "Database Systems",
      level: "300 Level",
      semester: "1st Semester",
      resources: "74",
      status: "Review",
      updated: "Apr 21, 2026",
    },
    {
      code: "CSC 405",
      title: "Artificial Intelligence",
      level: "400 Level",
      semester: "2nd Semester",
      resources: "49",
      status: "Active",
      updated: "Apr 18, 2026",
    },
  ],
  MAT: [
    {
      code: "MAT 201",
      title: "Linear Algebra",
      level: "200 Level",
      semester: "2nd Semester",
      resources: "96",
      status: "Active",
      updated: "Apr 28, 2026",
    },
    {
      code: "MAT 101",
      title: "General Mathematics",
      level: "100 Level",
      semester: "1st Semester",
      resources: "58",
      status: "Active",
      updated: "Apr 20, 2026",
    },
    {
      code: "STA 205",
      title: "Statistics for Science",
      level: "200 Level",
      semester: "2nd Semester",
      resources: "42",
      status: "Active",
      updated: "Apr 17, 2026",
    },
  ],
  PHY: [
    {
      code: "PHY 101",
      title: "General Physics",
      level: "100 Level",
      semester: "1st Semester",
      resources: "124",
      status: "Active",
      updated: "Apr 26, 2026",
    },
    {
      code: "PHY 207",
      title: "Modern Physics",
      level: "200 Level",
      semester: "2nd Semester",
      resources: "38",
      status: "Review",
      updated: "Apr 19, 2026",
    },
    {
      code: "PHY 303",
      title: "Electromagnetism",
      level: "300 Level",
      semester: "1st Semester",
      resources: "22",
      status: "Active",
      updated: "Apr 15, 2026",
    },
  ],
  CHM: [
    {
      code: "CHM 101",
      title: "Introductory Chemistry",
      level: "100 Level",
      semester: "1st Semester",
      resources: "78",
      status: "Review",
      updated: "Apr 24, 2026",
    },
    {
      code: "CHM 205",
      title: "Organic Chemistry",
      level: "200 Level",
      semester: "2nd Semester",
      resources: "33",
      status: "Active",
      updated: "Apr 16, 2026",
    },
    {
      code: "CHM 302",
      title: "Analytical Chemistry",
      level: "300 Level",
      semester: "1st Semester",
      resources: "25",
      status: "Draft",
      updated: "Apr 12, 2026",
    },
  ],
  BIO: [
    {
      code: "BIO 201",
      title: "Cell Biology",
      level: "200 Level",
      semester: "2nd Semester",
      resources: "63",
      status: "Active",
      updated: "Apr 22, 2026",
    },
    {
      code: "BIO 101",
      title: "General Biology",
      level: "100 Level",
      semester: "1st Semester",
      resources: "44",
      status: "Active",
      updated: "Apr 14, 2026",
    },
    {
      code: "BIO 305",
      title: "Genetics",
      level: "300 Level",
      semester: "2nd Semester",
      resources: "17",
      status: "Active",
      updated: "Apr 11, 2026",
    },
  ],
  CIV: [
    {
      code: "CIV 301",
      title: "Structural Analysis",
      level: "300 Level",
      semester: "1st Semester",
      resources: "44",
      status: "Draft",
      updated: "Apr 19, 2026",
    },
    {
      code: "CIV 205",
      title: "Engineering Surveying",
      level: "200 Level",
      semester: "2nd Semester",
      resources: "12",
      status: "Active",
      updated: "Apr 10, 2026",
    },
    {
      code: "CIV 401",
      title: "Construction Management",
      level: "400 Level",
      semester: "1st Semester",
      resources: "8",
      status: "Review",
      updated: "Apr 8, 2026",
    },
  ],
};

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
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function normalizeCourseCode(value: string) {
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function getDepartment(departmentCode: string) {
  return (
    departments.find(
      (department) =>
        normalizeDepartmentCode(department.code) === departmentCode,
    ) ?? null
  );
}

function StatusChip({ status }: { status: DepartmentDetail["status"] }) {
  const tone =
    status === "Active"
      ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
      : status === "Review"
        ? "border-amber-500/18 bg-amber-500/14 text-amber-200"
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

export default async function AdminDepartmentDetailPage({
  params,
}: {
  params: Promise<{ departmentCode: string }>;
}) {
  const { departmentCode } = await params;
  const department = getDepartment(departmentCode);

  if (!department) {
    notFound();
  }

  const recentCourses = recentCoursesByDepartment[department.code] ?? [];
  const kpis = [
    {
      label: "Total Courses",
      value: department.courses,
      delta: "+2",
      sub: "mapped courses",
      icon: BookOpen,
      iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
    },
    {
      label: "Students",
      value: department.students,
      delta: "+8%",
      sub: "department spread",
      icon: Users,
      iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    },
    {
      label: "Resources",
      value: department.resources,
      delta: "+12%",
      sub: "attached materials",
      icon: FileText,
      iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
    },
    {
      label: "Pending Review",
      value: department.pendingReviews,
      delta: "-14%",
      sub: "needs action",
      icon: Clock3,
      iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
    },
    {
      label: "Completion",
      value: department.completionRate,
      delta: "+4%",
      sub: "metadata health",
      icon: CheckCircle2,
      iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Link
          href="/admin/departments"
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to departments
        </Link>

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
                      className="border-b border-[#1a2238] px-3.5 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-[#2d4060]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentCourses.map((course) => (
                  <tr
                    key={course.code}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-0"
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
