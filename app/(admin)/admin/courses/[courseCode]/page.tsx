import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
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

type CourseDetail = {
  code: string;
  title: string;
  department: string;
  faculty: string;
  level: string;
  semester: string;
  status: "Active" | "Review" | "Draft";
  lecturer: string;
  students: string;
  resources: string;
  downloads: string;
  pendingReviews: string;
  completionRate: string;
  lastUpdated: string;
  description: string;
};

const courses: CourseDetail[] = [
  {
    code: "CSC 203",
    title: "Data Structures",
    department: "Computer Science",
    faculty: "Faculty of Natural Sciences",
    level: "200 Level",
    semester: "2nd Semester",
    status: "Active",
    lecturer: "Dr. Sarah Johnson",
    students: "4,218",
    resources: "182",
    downloads: "12,560",
    pendingReviews: "6",
    completionRate: "84%",
    lastUpdated: "Apr 29, 2026",
    description:
      "Core data structures course covering arrays, linked lists, stacks, queues, trees, graphs, algorithmic thinking, and implementation patterns.",
  },
  {
    code: "MAT 201",
    title: "Linear Algebra",
    department: "Mathematics",
    faculty: "Faculty of Natural Sciences",
    level: "200 Level",
    semester: "2nd Semester",
    status: "Active",
    lecturer: "Prof. Alex Thompson",
    students: "3,102",
    resources: "96",
    downloads: "8,940",
    pendingReviews: "2",
    completionRate: "78%",
    lastUpdated: "Apr 28, 2026",
    description:
      "Matrix algebra, vector spaces, linear transformations, eigenvalues, and practical problem-solving for science and engineering students.",
  },
  {
    code: "PHY 101",
    title: "General Physics",
    department: "Physics",
    faculty: "Faculty of Physical Sciences",
    level: "100 Level",
    semester: "1st Semester",
    status: "Active",
    lecturer: "Dr. Michael Chen",
    students: "2,781",
    resources: "124",
    downloads: "7,826",
    pendingReviews: "4",
    completionRate: "72%",
    lastUpdated: "Apr 26, 2026",
    description:
      "Introductory mechanics, motion, energy, waves, and laboratory foundations for first-year science students.",
  },
  {
    code: "CMP 201",
    title: "Computer Programming II",
    department: "Computer Science",
    faculty: "Faculty of Natural Sciences",
    level: "200 Level",
    semester: "1st Semester",
    status: "Active",
    lecturer: "Dr. Fatima Ali",
    students: "2,346",
    resources: "151",
    downloads: "9,320",
    pendingReviews: "3",
    completionRate: "81%",
    lastUpdated: "Apr 25, 2026",
    description:
      "Intermediate programming course focused on structured problem-solving, data modeling, reusable functions, and implementation practice.",
  },
  {
    code: "CHM 101",
    title: "Introductory Chemistry",
    department: "Chemistry",
    faculty: "Faculty of Natural Sciences",
    level: "100 Level",
    semester: "1st Semester",
    status: "Review",
    lecturer: "Prof. Alex Thompson",
    students: "1,902",
    resources: "78",
    downloads: "5,430",
    pendingReviews: "5",
    completionRate: "68%",
    lastUpdated: "Apr 24, 2026",
    description:
      "Foundational chemistry course covering atomic structure, bonding, stoichiometry, reactions, and introductory laboratory concepts.",
  },
  {
    code: "BIO 201",
    title: "Cell Biology",
    department: "Biology",
    faculty: "Faculty of Life Sciences",
    level: "200 Level",
    semester: "2nd Semester",
    status: "Active",
    lecturer: "Dr. Fatima Ali",
    students: "1,477",
    resources: "63",
    downloads: "4,980",
    pendingReviews: "1",
    completionRate: "76%",
    lastUpdated: "Apr 22, 2026",
    description:
      "Study of cell structure, organelles, membrane transport, cell signaling, and core molecular processes in living systems.",
  },
  {
    code: "CIV 301",
    title: "Structural Analysis",
    department: "Civil Engineering",
    faculty: "Faculty of Engineering",
    level: "300 Level",
    semester: "1st Semester",
    status: "Draft",
    lecturer: "Engr. James Wilson",
    students: "986",
    resources: "44",
    downloads: "2,760",
    pendingReviews: "7",
    completionRate: "52%",
    lastUpdated: "Apr 19, 2026",
    description:
      "Engineering analysis course focused on loads, supports, internal forces, deflection, trusses, beams, and structural behavior.",
  },
];

const latestResources = [
  {
    title: "Lecture Notes 1: Introduction",
    type: "Lecture Notes",
    typeTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    status: "Published",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    uploadedBy: "Dr. Sarah Johnson",
    date: "Apr 29, 2026",
    iconTone: "border-rose-500/18 bg-rose-500/14 text-rose-300",
  },
  {
    title: "Data Structures Overview Slides",
    type: "Slides",
    typeTone: "border-blue-500/18 bg-blue-500/14 text-blue-200",
    status: "Published",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    uploadedBy: "Dr. Michael Chen",
    date: "Apr 27, 2026",
    iconTone: "border-amber-500/18 bg-amber-500/14 text-amber-300",
  },
  {
    title: "Past Questions 2019 - 2025",
    type: "Past Questions",
    typeTone: "border-orange-500/18 bg-orange-500/14 text-orange-200",
    status: "Published",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    uploadedBy: "Admin User",
    date: "Apr 25, 2026",
    iconTone: "border-rose-500/18 bg-rose-500/14 text-rose-300",
  },
  {
    title: "Arrays and Linked Lists",
    type: "Lecture Notes",
    typeTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    status: "Under Review",
    statusTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    uploadedBy: "Dr. Sarah Johnson",
    date: "Apr 22, 2026",
    iconTone: "border-rose-500/18 bg-rose-500/14 text-rose-300",
  },
] as const;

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

function normalizeCourseCode(value: string) {
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function getCourse(courseCode: string) {
  return (
    courses.find((course) => normalizeCourseCode(course.code) === courseCode) ??
    null
  );
}

function StatusChip({ status }: { status: CourseDetail["status"] }) {
  const tone =
    status === "Active"
      ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
      : status === "Review"
        ? "border-amber-500/18 bg-amber-500/14 text-amber-200"
        : "border-slate-500/18 bg-slate-500/10 text-slate-300";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[11px] font-medium ${tone}`}>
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
  icon: typeof Layers3;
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

export default async function AdminCourseDetailPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const course = getCourse(courseCode);

  if (!course) {
    notFound();
  }

  const kpis = [
    {
      label: "Total Resources",
      value: course.resources,
      delta: "+12%",
      sub: "vs last month",
      icon: FileText,
      iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
    },
    {
      label: "Downloads",
      value: course.downloads,
      delta: "+15%",
      sub: "resource pulls",
      icon: Download,
      iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
    },
    {
      label: "Pending Review",
      value: course.pendingReviews,
      delta: "-14%",
      sub: "needs action",
      icon: Clock3,
      iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
    },
    {
      label: "Students",
      value: course.students,
      delta: "+8%",
      sub: "enrolled",
      icon: Users,
      iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    },
    {
      label: "Completion",
      value: course.completionRate,
      delta: "+4%",
      sub: "course progress",
      icon: CheckCircle2,
      iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300",
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Link
          href="/admin/courses"
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to courses
        </Link>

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
              <div className="mt-4 flex flex-wrap gap-2">
                <InfoChip icon={Layers3} label="Department" value={course.department} />
                <InfoChip icon={GraduationCap} label="Level" value={course.level} />
                <InfoChip icon={CalendarDays} label="Semester" value={course.semester} />
                <InfoChip icon={ShieldCheck} label="Faculty" value={course.faculty} />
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
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stat.delta.startsWith("-") ? "bg-rose-500/10 text-rose-300" : "bg-emerald-500/10 text-emerald-300"}`}>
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
                          className="border-b border-[#1a2238] px-3.5 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-[#2d4060]"
                        >
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {latestResources.map((resource) => (
                    <tr
                      key={resource.title}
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
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${resource.typeTone}`}>
                          {resource.type}
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${resource.statusTone}`}>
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>
      </section>
    </div>
  );
}
