import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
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

type FacultyDetail = {
  code: string;
  name: string;
  dean: string;
  status: "Active" | "Review" | "Draft";
  departments: string;
  activeDepartments: string;
  courses: string;
  students: string;
  resources: string;
  downloads: string;
  pendingReviews: string;
  completionRate: string;
  lastUpdated: string;
  description: string;
};

type RecentDepartment = {
  code: string;
  name: string;
  head: string;
  courses: string;
  resources: string;
  status: FacultyDetail["status"];
  updated: string;
};

const faculties: FacultyDetail[] = [
  {
    code: "FNS",
    name: "Faculty of Natural Sciences",
    dean: "Prof. Helen Martins",
    status: "Active",
    departments: "5",
    activeDepartments: "4",
    courses: "25",
    students: "9,222",
    resources: "834",
    downloads: "42,680",
    pendingReviews: "11",
    completionRate: "82%",
    lastUpdated: "Apr 29, 2026",
    description:
      "Groups natural science departments, courses, and learning materials across computing, mathematics, chemistry, and related academic units.",
  },
  {
    code: "FPS",
    name: "Faculty of Physical Sciences",
    dean: "Dr. Michael Chen",
    status: "Active",
    departments: "3",
    activeDepartments: "3",
    courses: "11",
    students: "2,781",
    resources: "284",
    downloads: "15,826",
    pendingReviews: "4",
    completionRate: "72%",
    lastUpdated: "Apr 26, 2026",
    description:
      "Organizes physical science departments, laboratory-heavy courses, and resource coverage for physics and applied science programs.",
  },
  {
    code: "FLS",
    name: "Faculty of Life Sciences",
    dean: "Dr. Fatima Ali",
    status: "Active",
    departments: "2",
    activeDepartments: "2",
    courses: "7",
    students: "1,477",
    resources: "124",
    downloads: "8,980",
    pendingReviews: "2",
    completionRate: "76%",
    lastUpdated: "Apr 22, 2026",
    description:
      "Covers biology and life science departments with resources for cell biology, genetics, ecology, and physiology.",
  },
  {
    code: "ENG",
    name: "Faculty of Engineering",
    dean: "Engr. James Wilson",
    status: "Draft",
    departments: "4",
    activeDepartments: "3",
    courses: "4",
    students: "986",
    resources: "64",
    downloads: "4,760",
    pendingReviews: "7",
    completionRate: "52%",
    lastUpdated: "Apr 19, 2026",
    description:
      "Supports engineering departments and course materials for structural, construction, surveying, and design workflows.",
  },
  {
    code: "MGT",
    name: "Faculty of Management Sciences",
    dean: "Dr. Adaeze Nwosu",
    status: "Review",
    departments: "2",
    activeDepartments: "1",
    courses: "6",
    students: "1,214",
    resources: "72",
    downloads: "5,180",
    pendingReviews: "5",
    completionRate: "64%",
    lastUpdated: "Apr 16, 2026",
    description:
      "Maintains management, accounting, finance, and business-related academic records as the platform expands.",
  },
  {
    code: "ART",
    name: "Faculty of Arts",
    dean: "Prof. Alex Thompson",
    status: "Active",
    departments: "2",
    activeDepartments: "2",
    courses: "5",
    students: "872",
    resources: "52",
    downloads: "3,940",
    pendingReviews: "1",
    completionRate: "74%",
    lastUpdated: "Apr 12, 2026",
    description:
      "Groups arts and humanities departments, course catalogs, and student-facing study resources.",
  },
];

const recentDepartmentsByFaculty: Record<string, RecentDepartment[]> = {
  FNS: [
    {
      code: "CSC",
      name: "Computer Science",
      head: "Dr. Sarah Johnson",
      courses: "12",
      resources: "482",
      status: "Active",
      updated: "Apr 29, 2026",
    },
    {
      code: "MAT",
      name: "Mathematics",
      head: "Prof. Alex Thompson",
      courses: "8",
      resources: "216",
      status: "Active",
      updated: "Apr 28, 2026",
    },
    {
      code: "CHM",
      name: "Chemistry",
      head: "Dr. Adaeze Nwosu",
      courses: "5",
      resources: "136",
      status: "Review",
      updated: "Apr 24, 2026",
    },
  ],
  FPS: [
    {
      code: "PHY",
      name: "Physics",
      head: "Dr. Michael Chen",
      courses: "6",
      resources: "184",
      status: "Active",
      updated: "Apr 26, 2026",
    },
    {
      code: "AST",
      name: "Astronomy",
      head: "Dr. Naomi Peters",
      courses: "3",
      resources: "58",
      status: "Review",
      updated: "Apr 20, 2026",
    },
    {
      code: "GEO",
      name: "Geology",
      head: "Dr. Samuel Okoye",
      courses: "2",
      resources: "42",
      status: "Active",
      updated: "Apr 18, 2026",
    },
  ],
  FLS: [
    {
      code: "BIO",
      name: "Biology",
      head: "Dr. Fatima Ali",
      courses: "7",
      resources: "124",
      status: "Active",
      updated: "Apr 22, 2026",
    },
    {
      code: "MCB",
      name: "Microbiology",
      head: "Dr. Grace Bello",
      courses: "3",
      resources: "38",
      status: "Active",
      updated: "Apr 14, 2026",
    },
  ],
  ENG: [
    {
      code: "CIV",
      name: "Civil Engineering",
      head: "Engr. James Wilson",
      courses: "4",
      resources: "64",
      status: "Draft",
      updated: "Apr 19, 2026",
    },
    {
      code: "MEE",
      name: "Mechanical Engineering",
      head: "Engr. Paul Adams",
      courses: "3",
      resources: "24",
      status: "Review",
      updated: "Apr 13, 2026",
    },
  ],
  MGT: [
    {
      code: "ACC",
      name: "Accounting",
      head: "Dr. Ruth James",
      courses: "3",
      resources: "42",
      status: "Active",
      updated: "Apr 16, 2026",
    },
    {
      code: "BUS",
      name: "Business Administration",
      head: "Dr. Adaeze Nwosu",
      courses: "3",
      resources: "30",
      status: "Review",
      updated: "Apr 12, 2026",
    },
  ],
  ART: [
    {
      code: "ENG",
      name: "English Studies",
      head: "Prof. Alex Thompson",
      courses: "3",
      resources: "34",
      status: "Active",
      updated: "Apr 12, 2026",
    },
    {
      code: "HIS",
      name: "History",
      head: "Dr. Mary Collins",
      courses: "2",
      resources: "18",
      status: "Active",
      updated: "Apr 8, 2026",
    },
  ],
};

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
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function normalizeDepartmentCode(value: string) {
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function getFaculty(facultyCode: string) {
  return (
    faculties.find(
      (faculty) => normalizeFacultyCode(faculty.code) === facultyCode,
    ) ?? null
  );
}

function StatusChip({ status }: { status: FacultyDetail["status"] }) {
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

export default async function AdminFacultyDetailPage({
  params,
}: {
  params: Promise<{ facultyCode: string }>;
}) {
  const { facultyCode } = await params;
  const faculty = getFaculty(facultyCode);

  if (!faculty) {
    notFound();
  }

  const recentDepartments = recentDepartmentsByFaculty[faculty.code] ?? [];
  const kpis = [
    {
      label: "Departments",
      value: faculty.departments,
      delta: "+2",
      sub: "academic units",
      icon: GraduationCap,
      iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
    },
    {
      label: "Courses",
      value: faculty.courses,
      delta: "+7%",
      sub: "mapped courses",
      icon: BookOpen,
      iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    },
    {
      label: "Resources",
      value: faculty.resources,
      delta: "+12%",
      sub: "attached materials",
      icon: FileText,
      iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
    },
    {
      label: "Pending Review",
      value: faculty.pendingReviews,
      delta: "-10%",
      sub: "needs action",
      icon: Clock3,
      iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
    },
    {
      label: "Completion",
      value: faculty.completionRate,
      delta: "+4%",
      sub: "faculty health",
      icon: CheckCircle2,
      iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Link
          href="/admin/faculties"
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to faculties
        </Link>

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
                      className="border-b border-[#1a2238] px-3.5 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-[#2d4060]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentDepartments.map((department) => (
                  <tr
                    key={department.code}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-0"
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
