import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers3,
  MoreVertical,
  Sparkles,
  Tag,
  Users,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const resource = {
  title: "Data Structures Lecture Notes.pdf",
  status: "Pending Review",
  course: "CSC 203",
  department: "Computer Science",
  uploader: "John Doe",
  email: "john.doe@student.edu",
  uploadedAt: "2 hours ago",
  submittedAt: "Apr 30, 2024 • 10:30 AM",
  description:
    "Complete lecture notes covering arrays, linked lists, stacks, queues, trees, and graph implementations. Includes examples and practice problems.",
  size: "2.4 MB",
  pages: "48",
  type: "PDF Document",
  year: "2023/2024",
  semester: "Second Semester",
  filename: "DS_Lecture_Notes_Final.pdf",
  path: "resources/2024/csc203/john-doe/data-structures-notes.pdf",
};

const detailItems: Array<{
  label: string;
  value: string;
  icon: LucideIcon;
}> = [
  { label: "File Size", value: resource.size, icon: FileText },
  { label: "Pages", value: resource.pages, icon: Layers3 },
  { label: "File Type", value: resource.type, icon: FolderOpen },
  { label: "Course Code", value: resource.course, icon: GraduationCap },
  { label: "Academic Year", value: resource.year, icon: CalendarDays },
  { label: "Semester", value: resource.semester, icon: BookOpen },
];

const tags = [
  {
    label: "Data Structures",
    className: "border-violet-500/18 bg-violet-500/14 text-violet-200",
  },
  {
    label: "Algorithms",
    className: "border-sky-500/18 bg-sky-500/14 text-sky-200",
  },
  {
    label: "Lecture Notes",
    className: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    label: "CS",
    className: "border-amber-500/18 bg-amber-500/14 text-amber-200",
  },
] as const;

const chartBars = [35, 50, 38, 34, 54, 42, 60, 63, 76, 58, 45, 62, 49, 66, 70, 84, 72];

function DetailItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-[14px] border border-[#1a2238] bg-[#0b1120] p-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0d1326] text-slate-400">
        <Icon className="h-4 w-4" strokeWidth={2} />
      </div>
      <p className="mt-3 text-[11px] uppercase tracking-[0.05em] text-slate-500">
        {label}
      </p>
      <p className="mt-1.5 truncate text-[14px] font-medium text-slate-100">
        {value}
      </p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className={`rounded-[14px] border p-4 ${tone}`}>
      <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0d1326]">
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </div>
      <p className="mt-5 text-[28px] font-semibold leading-none tracking-[-0.05em] text-slate-50">
        {value}
      </p>
      <p className="mt-1.5 text-[12px] text-slate-500">{label}</p>
    </div>
  );
}

export default function AdminSingleResourcePage() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-4">
          <Link
            href="/admin/resources"
            className="inline-flex items-center gap-2 text-[14px] font-medium text-slate-200 transition hover:text-violet-300"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.25} />
            Back to Resources
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <MoreVertical size={14} />
            More Actions
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-rose-500/18 bg-rose-500/8 px-4 text-[13px] font-medium text-rose-200 transition hover:border-rose-400/30">
            <XCircle size={14} />
            Reject
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <CheckCircle2 size={14} />
            Approve Resource
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="flex h-[86px] w-[72px] shrink-0 flex-col overflow-hidden rounded-[15px] bg-rose-400 text-rose-950 shadow-[0_14px_28px_rgba(244,63,94,0.14)]">
              <div className="flex flex-1 items-center justify-center">
                <FileText className="h-8 w-8" strokeWidth={2.2} />
              </div>
              <div className="bg-rose-500 px-2 py-1 text-center text-[13px] font-bold text-white">
                PDF
              </div>
            </div>

            <div className="min-w-0">
              <span className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-violet-200">
                {resource.status}
              </span>
              <h1 className="mt-3 truncate text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
                {resource.title}
              </h1>
              <p className="mt-2 text-[13px] text-slate-400">
                {resource.course} <span className="px-1.5 text-[#233247]">•</span>
                {resource.department}
              </p>
              <p className="mt-2 text-[12px] text-slate-500">
                Uploaded by {resource.uploader}
                <span className="px-1 text-[#233247]">•</span>
                {resource.email}
                <span className="px-1 text-[#233247]">•</span>
                {resource.uploadedAt}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <article className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-violet-500/18 bg-violet-500/10 text-violet-300">
                <Sparkles className="h-4 w-4" strokeWidth={2.1} />
              </div>
              <div>
                <h2 className="text-[16px] font-semibold text-slate-50">
                  Resource Details
                </h2>
                <p className="mt-1 text-[12px] text-slate-500">
                  File metadata, academic context, and source references.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-[16px] border border-[#1a2238] bg-[#0b1120] p-5">
              <p className="text-[11px] uppercase tracking-[0.06em] text-slate-500">
                Description
              </p>
              <p className="mt-3 max-w-[760px] text-[14px] leading-7 text-slate-300">
                {resource.description}
              </p>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {detailItems.map((item) => (
                <DetailItem key={item.label} {...item} />
              ))}
            </div>

            <div className="mt-6 rounded-[16px] border border-[#1a2238] bg-[#0b1120] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0d1326] text-slate-400">
                  <Tag className="h-4 w-4" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.05em] text-slate-500">
                    Tags
                  </p>
                  <p className="mt-1 text-[13px] text-slate-400">
                    Discoverability and moderation labels.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag.label}
                    className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] ${tag.className}`}
                  >
                    {tag.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 grid gap-4 xl:grid-cols-[0.72fr_1.28fr]">
              <div className="rounded-[16px] border border-[#1a2238] bg-[#0b1120] p-5">
                <p className="text-[11px] uppercase tracking-[0.05em] text-slate-500">
                  Original Filename
                </p>
                <p className="mt-3 break-words text-[14px] font-medium text-slate-100">
                  {resource.filename}
                </p>
              </div>

              <div className="rounded-[16px] border border-[#1a2238] bg-[#0b1120] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.05em] text-slate-500">
                      Storage Path
                    </p>
                    <p className="mt-3 break-all font-mono text-[12px] text-slate-400">
                      {resource.path}
                    </p>
                  </div>
                  <button className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0d1326] text-slate-400 transition hover:border-violet-500/25 hover:text-violet-300">
                    <Copy size={13} />
                  </button>
                </div>
              </div>
            </div>
          </article>

          <article className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-blue-500/18 bg-blue-500/10 text-blue-300">
                  <Users className="h-4 w-4" strokeWidth={2.1} />
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-slate-50">
                    Uploader Information
                  </h2>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Profile summary and publishing performance.
                  </p>
                </div>
              </div>

              <button className="inline-flex items-center gap-1 text-[12px] font-medium text-violet-300 hover:text-violet-200">
                View User Profile
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-6 rounded-[16px] border border-[#1a2238] bg-[#0b1120] p-5">
              <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[18px] font-semibold text-slate-900">
                    JD
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[17px] font-semibold text-slate-50">
                        John Doe
                      </p>
                      <span className="rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 text-[10px] text-violet-200">
                        Student
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-slate-400">
                      john.doe@student.edu
                    </p>
                    <p className="mt-1 text-[13px] text-slate-500">
                      Computer Science • 200 Level
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 xl:min-w-[420px]">
                  {[
                    ["12", "Resources", "Uploaded"],
                    ["98%", "Approval", "Rate"],
                    ["245", "Total", "Downloads"],
                  ].map(([value, top, bottom]) => (
                    <div
                      key={`${top}-${bottom}`}
                      className="rounded-[14px] border border-[#1a2238] bg-[#0d1326] p-4"
                    >
                      <p className="text-[24px] font-semibold tracking-[-0.04em] text-slate-50">
                        {value}
                      </p>
                      <p className="mt-2 text-[11px] uppercase tracking-[0.05em] text-slate-500">
                        {top}
                      </p>
                      <p className="mt-1 text-[12px] text-slate-400">{bottom}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>

        <aside className="space-y-4">
          <article className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
            <h2 className="text-[16px] font-semibold text-slate-50">
              Status & Moderation
            </h2>

            <div className="mt-5 rounded-[14px] border border-amber-500/16 bg-amber-500/8 p-4">
              <div className="flex gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-300">
                  <Clock3 className="h-5 w-5" strokeWidth={2.2} />
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Current Status</p>
                  <p className="mt-1 text-[14px] font-semibold text-amber-200">
                    Pending Review
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Submitted on {resource.submittedAt}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-[12px] font-medium text-slate-400">
                Review Notes
              </p>
              <div className="mt-3 rounded-[13px] border border-[#25314d] bg-[#0b1120] p-3">
                <textarea
                  placeholder="Add review notes..."
                  className="min-h-[82px] w-full resize-none bg-transparent text-[13px] text-slate-100 outline-none placeholder:text-slate-500"
                />
                <div className="flex justify-end">
                  <button className="rounded-[10px] bg-gradient-to-br from-indigo-500 to-indigo-700 px-3.5 py-2 text-[12px] font-medium text-white">
                    Save Notes
                  </button>
                </div>
              </div>
            </div>
          </article>

          <article className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-emerald-500/18 bg-emerald-500/10 text-emerald-300">
                  <Eye className="h-4 w-4" strokeWidth={2.1} />
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-slate-50">
                    Resource Analytics
                  </h2>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Engagement signals across the last 30 days.
                  </p>
                </div>
              </div>

              <button className="inline-flex items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 py-2 text-[12px] text-slate-300">
                Last 30 Days
              </button>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <MetricCard
                icon={Eye}
                value="1,247"
                label="Views"
                tone="border-violet-500/14 bg-violet-500/8 text-violet-300"
              />
              <MetricCard
                icon={Download}
                value="342"
                label="Downloads"
                tone="border-sky-500/14 bg-sky-500/8 text-sky-300"
              />
              <MetricCard
                icon={Users}
                value="89"
                label="Users"
                tone="border-emerald-500/14 bg-emerald-500/8 text-emerald-300"
              />
            </div>

            <div className="mt-5 rounded-[16px] border border-[#1a2238] bg-[#0b1120] p-4">
              <div className="flex h-[150px] items-end gap-2">
                {chartBars.map((height, index) => (
                  <div
                    key={index}
                    className="flex-1 rounded-t-full bg-gradient-to-t from-violet-600/20 via-violet-500/55 to-violet-300"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
              <div className="mt-4 flex justify-between text-[11px] text-slate-500">
                <span>Apr 1</span>
                <span>Apr 7</span>
                <span>Apr 13</span>
                <span>Apr 19</span>
                <span>Apr 25</span>
                <span>Apr 30</span>
              </div>
            </div>
          </article>
        </aside>
      </section>
    </div>
  );
}
