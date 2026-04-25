import {
  Eye,
  Pencil,
  MoreVertical,
  Download,
  Upload,
  TrendingUp,
  TrendingDown,
  Search,
  Folder,
  CheckCircle2,
  Clock3,
  XCircle,
  DownloadIcon,
  ChevronDown,
} from "lucide-react";

const stats = [
  {
    label: "Total Resources",
    value: "8,459",
    delta: "2.8%",
    up: true,
    sub: "vs last month",
    icon: Folder,
    tone: "from-violet-500/20 to-fuchsia-500/10 text-violet-300 border-violet-500/20",
  },
  {
    label: "Approved",
    value: "7,982",
    delta: "94.4%",
    up: true,
    sub: "approval rate",
    icon: CheckCircle2,
    tone: "from-blue-500/20 to-indigo-500/10 text-blue-300 border-blue-500/20",
  },
  {
    label: "Pending Review",
    value: "142",
    delta: "1.7%",
    up: false,
    sub: "needs attention",
    icon: Clock3,
    tone: "from-amber-500/20 to-orange-500/10 text-amber-300 border-amber-500/20",
  },
  {
    label: "Rejected",
    value: "335",
    delta: "3.9%",
    up: false,
    sub: "this month",
    icon: XCircle,
    tone: "from-rose-500/20 to-pink-500/10 text-rose-300 border-rose-500/20",
  },
  {
    label: "Total Downloads",
    value: "248,921",
    delta: "this month",
    up: true,
    sub: "active demand",
    icon: DownloadIcon,
    tone: "from-emerald-500/20 to-cyan-500/10 text-emerald-300 border-emerald-500/20",
  },
] as const;

const resources = [
  {
    name: "Data Structures Lecture Notes.pdf",
    size: "2.4 MB",
    ext: "PDF",
    extTone: "bg-rose-400/20 text-rose-200 border-rose-400/18",
    course: "CSC 203",
    courseTone: "bg-violet-500/14 text-violet-200 border-violet-500/18",
    uploader: "John Doe",
    role: "CS Student",
    time: "2 hours ago",
    downloads: 1247,
    status: "Pending",
    statusTone: "bg-amber-500/14 text-amber-200 border-amber-500/18",
  },
  {
    name: "MAT 201 Past Questions 2019-2023.docx",
    size: "5.1 MB",
    ext: "DOCX",
    extTone: "bg-blue-400/20 text-blue-200 border-blue-400/18",
    course: "MAT 201",
    courseTone: "bg-blue-500/14 text-blue-200 border-blue-500/18",
    uploader: "Sarah Johnson",
    role: "Mathematics",
    time: "5 hours ago",
    downloads: 3892,
    status: "Approved",
    statusTone: "bg-emerald-500/14 text-emerald-200 border-emerald-500/18",
  },
  {
    name: "Physics Lab Manual.zip",
    size: "12.8 MB",
    ext: "ZIP",
    extTone: "bg-emerald-400/20 text-emerald-200 border-emerald-400/18",
    course: "PHY 101",
    courseTone: "bg-emerald-500/14 text-emerald-200 border-emerald-500/18",
    uploader: "Michael Chen",
    role: "Physics",
    time: "Yesterday",
    downloads: 856,
    status: "Approved",
    statusTone: "bg-emerald-500/14 text-emerald-200 border-emerald-500/18",
  },
  {
    name: "Introduction to Algorithms.pptx",
    size: "8.3 MB",
    ext: "PPTX",
    extTone: "bg-violet-400/20 text-violet-200 border-violet-400/18",
    course: "CSC 203",
    courseTone: "bg-violet-500/14 text-violet-200 border-violet-500/18",
    uploader: "Emily Davis",
    role: "Computer Science",
    time: "2 days ago",
    downloads: 2104,
    status: "Rejected",
    statusTone: "bg-rose-500/14 text-rose-200 border-rose-500/18",
  },
  {
    name: "Chemistry Formulas Sheet.pdf",
    size: "1.2 MB",
    ext: "PDF",
    extTone: "bg-rose-400/20 text-rose-200 border-rose-400/18",
    course: "CHM 101",
    courseTone: "bg-amber-500/14 text-amber-200 border-amber-500/18",
    uploader: "Alex Thompson",
    role: "Chemistry",
    time: "3 days ago",
    downloads: 1563,
    status: "Approved",
    statusTone: "bg-emerald-500/14 text-emerald-200 border-emerald-500/18",
  },
  {
    name: "CSC 203 Assignment 2 Solution.docx",
    size: "3.7 MB",
    ext: "DOCX",
    extTone: "bg-blue-400/20 text-blue-200 border-blue-400/18",
    course: "CSC 203",
    courseTone: "bg-violet-500/14 text-violet-200 border-violet-500/18",
    uploader: "Lisa Wang",
    role: "Teaching Assistant",
    time: "Mar 28, 2024",
    downloads: 4221,
    status: "Approved",
    statusTone: "bg-emerald-500/14 text-emerald-200 border-emerald-500/18",
  },
] as const;

export default function AdminResources() {
  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Resources
          </h1>
          <p className="mt-2 text-[14px] text-slate-400">
            Manage and moderate all learning resources on the platform.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="inline-flex items-center gap-2 rounded-[12px] border border-[#233247] bg-[#0d1326] px-5 py-3 text-[14px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[#121a31]">
            <Download size={15} />
            Export Report
          </button>
          <button className="inline-flex items-center gap-2 rounded-[12px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-5 py-3 text-[14px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Upload size={15} />
            Upload Resource
          </button>
        </div>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-[15px] border border-[#1c2740] bg-[#0d1326] px-4 py-4 shadow-[0_10px_24px_rgba(0,0,0,0.18)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`inline-flex h-11 w-11 items-center justify-center rounded-[12px] border bg-gradient-to-br ${stat.tone}`}
              >
                <stat.icon size={17} />
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  stat.up
                    ? "bg-violet-500/10 text-violet-300"
                    : stat.label === "Rejected"
                      ? "bg-rose-500/10 text-rose-300"
                      : "bg-amber-500/10 text-amber-300"
                }`}
              >
                {stat.delta === "this month" ? null : stat.up ? (
                  <TrendingUp size={11} />
                ) : (
                  <TrendingDown size={11} />
                )}
                {stat.delta}
              </span>
            </div>
            <div className="mt-4">
              <div className="text-[11px] font-medium text-slate-400">
                {stat.label}
              </div>
              <div className="mt-2 text-[24px] font-semibold leading-none tracking-[-0.03em] text-slate-50">
                {stat.value}
              </div>
              <div className="mt-2 text-[12px] text-slate-500">{stat.sub}</div>
            </div>
          </article>
        ))}
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_14px_32px_rgba(0,0,0,0.18)]">
        <div className="border-b border-[#1a2238] p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-[#25314d] bg-[#0b1120] px-4 py-3">
              <Search size={16} className="shrink-0 text-slate-500" />
              <input
                placeholder="Search resources by title, course, or uploader..."
                className="w-full border-none bg-transparent text-[14px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-1 flex-col gap-3 sm:flex-row xl:flex-none">
              <select className="min-w-[152px] appearance-none rounded-[12px] border border-[#25314d] bg-[#0b1120] px-4 py-3 text-[14px] text-slate-200 outline-none">
                <option>All Courses</option>
              </select>
              <select className="min-w-[152px] appearance-none rounded-[12px] border border-[#25314d] bg-[#0b1120] px-4 py-3 text-[14px] text-slate-200 outline-none">
                <option>All Types</option>
              </select>
              <select className="min-w-[152px] appearance-none rounded-[12px] border border-[#25314d] bg-[#0b1120] px-4 py-3 text-[14px] text-slate-200 outline-none">
                <option>All Status</option>
              </select>
            </div>

            <div className="flex items-center gap-3 xl:ml-auto">
              <button className="inline-flex items-center rounded-[12px] px-4 py-3 text-[14px] font-medium text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100">
                Reset
              </button>
              <button className="inline-flex items-center gap-2 rounded-[12px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-5 py-3 text-[14px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 px-4 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-[13px] text-slate-400">
            Showing 1 - 10 of 8,459 resources
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[13px] text-slate-500">Sort by:</span>
            <button className="inline-flex items-center gap-2 rounded-[12px] border border-[#25314d] bg-[#0b1120] px-4 py-2.5 text-[14px] text-slate-100 transition hover:border-indigo-500/24">
              Latest Uploaded
              <ChevronDown size={15} className="text-slate-500" />
            </button>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="overflow-x-auto rounded-[16px] border border-[#1a2238] bg-[#111935]">
            <table className="w-full min-w-[1040px] border-collapse">
              <thead>
                <tr>
                  {[
                    "Resource",
                    "Course",
                    "Uploaded By",
                    "Uploaded",
                    "Downloads",
                    "Status",
                    "Actions",
                  ].map((head) => (
                    <th
                      key={head}
                      className="border-b border-[#1a2238] px-6 py-4 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-slate-500"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resources.map((resource) => (
                  <tr
                    key={resource.name}
                    className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border text-[9px] font-bold ${resource.extTone}`}
                        >
                          {resource.ext}
                        </div>
                        <div>
                          <div className="text-[13px] font-medium text-slate-100">
                            {resource.name}
                          </div>
                          <div className="mt-1 text-[12px] text-slate-500">
                            {resource.size}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] ${resource.courseTone}`}
                      >
                        {resource.course}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[linear-gradient(135deg,#60a5fa,#a855f7)] text-[11px] font-semibold text-white">
                          {resource.uploader
                            .split(" ")
                            .map((part) => part[0])
                            .join("")
                            .slice(0, 2)}
                        </div>
                        <div>
                          <div className="text-[13px] font-medium text-slate-100">
                            {resource.uploader}
                          </div>
                          <div className="mt-1 text-[12px] text-slate-500">
                            {resource.role}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-[13px] text-slate-400">
                      {resource.time}
                    </td>
                    <td className="px-6 py-5 text-[13px] font-medium text-slate-100">
                      {resource.downloads.toLocaleString()}
                    </td>
                    <td className="px-6 py-5">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] ${resource.statusTone}`}
                      >
                        {resource.status}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.10)] hover:text-indigo-300">
                          <Eye size={14} />
                        </button>
                        <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.10)] hover:text-indigo-300">
                          <Pencil size={14} />
                        </button>
                        <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.10)] hover:text-indigo-300">
                          <MoreVertical size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-[#1a2238] px-4 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <button className="inline-flex items-center gap-2 rounded-[12px] border border-[#25314d] bg-[#0b1120] px-4 py-3 text-[14px] text-slate-100">
              10
              <ChevronDown size={15} className="text-slate-500" />
            </button>
            <span className="text-[13px] text-slate-500">per page</span>
          </div>

          <div className="flex items-center gap-2">
            <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/24 hover:text-indigo-300">
              ‹
            </button>
            <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[13px] font-medium text-white">
              1
            </button>
            {[2, 3, 4, 5].map((page) => (
              <button
                key={page}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-transparent text-[13px] text-slate-300 transition hover:border-[#25314d] hover:bg-[#0b1120]"
              >
                {page}
              </button>
            ))}
            <span className="px-1 text-[13px] text-slate-500">...</span>
            <button className="inline-flex items-center justify-center rounded-[10px] border border-transparent px-2 text-[13px] text-slate-300 transition hover:border-[#25314d] hover:bg-[#0b1120]">
              846
            </button>
            <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/24 hover:text-indigo-300">
              ›
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[13px] text-slate-500">Go to page</span>
            <input
              defaultValue="1"
              className="w-14 rounded-[12px] border border-[#25314d] bg-[#0b1120] px-3 py-2.5 text-center text-[14px] text-slate-100 outline-none"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
