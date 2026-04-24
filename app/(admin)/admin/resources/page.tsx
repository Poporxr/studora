import {
  Eye,
  Pencil,
  MoreVertical,
  Download,
  Upload,
  TrendingUp,
  TrendingDown,
  Search,
} from "lucide-react";

const stats = [
  { label: "Total Resources", value: "8,459", delta: "+2.8%", up: true },
  { label: "Approved", value: "7,982", delta: "94.4%", up: true },
  { label: "Pending Review", value: "142", delta: "↓1.7%", up: false },
  { label: "Rejected", value: "335", delta: "+3.9%", up: false },
  { label: "Total Downloads", value: "248,921", delta: "this month", up: true },
] as const;

const resources = [
  {
    name: "Data Structures Lecture Notes.pdf",
    size: "2.4 MB",
    ext: "PDF",
    course: "CSC 203",
    uploader: "John Doe",
    role: "CS Student",
    time: "2 hours ago",
    downloads: 1247,
    status: "pending",
  },
  {
    name: "MAT 201 Past Questions 2019-2023.docx",
    size: "5.1 MB",
    ext: "DOCX",
    course: "MAT 201",
    uploader: "Sarah Johnson",
    role: "Mathematics",
    time: "5 hours ago",
    downloads: 3892,
    status: "approved",
  },
  {
    name: "Physics Lab Manual.zip",
    size: "12.8 MB",
    ext: "ZIP",
    course: "PHY 101",
    uploader: "Michael Chen",
    role: "Physics",
    time: "Yesterday",
    downloads: 856,
    status: "approved",
  },
  {
    name: "Introduction to Algorithms.pptx",
    size: "8.3 MB",
    ext: "PPTX",
    course: "CSC 203",
    uploader: "Emily Davis",
    role: "Computer Science",
    time: "2 days ago",
    downloads: 2104,
    status: "rejected",
  },
  {
    name: "Chemistry Formulas Sheet.pdf",
    size: "1.2 MB",
    ext: "PDF",
    course: "CHM 101",
    uploader: "Alex Thompson",
    role: "Chemistry",
    time: "3 days ago",
    downloads: 1563,
    status: "approved",
  },
  {
    name: "CSC 203 Assignment 2 Solution.docx",
    size: "3.7 MB",
    ext: "DOCX",
    course: "CSC 203",
    uploader: "Lisa Wang",
    role: "Teaching Assistant",
    time: "Mar 28, 2024",
    downloads: 4221,
    status: "approved",
  },
] as const;

export default function AdminResources() {
  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-100">
            Resources
          </h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Manage and moderate all learning resources on the platform.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]">
            <Download size={14} /> Export Report
          </button>
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Upload size={14} /> Upload Resource
          </button>
        </div>
      </div>

      <div className="mb-7 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((s) => (
          <div
            className="rounded-[14px] border border-[#233247] bg-[#111827] p-[18px_20px] shadow-[0_12px_30px_rgba(0,0,0,0.22)] transition hover:-translate-y-px hover:border-indigo-500/24 hover:shadow-[0_18px_42px_rgba(0,0,0,0.28)]"
            key={s.label}
          >
            <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-slate-400">
              {s.label}
            </div>
            <div className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.02em] text-slate-100">
              {s.value}
            </div>
            <div className="mt-2 flex items-center gap-1 font-mono text-[11px] text-slate-500">
              {s.up ? (
                <TrendingUp size={10} className="text-indigo-400" />
              ) : (
                <TrendingDown size={10} className="text-slate-500" />
              )}
              <span className={s.up ? "text-indigo-400" : "text-slate-500"}>
                {s.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl">
        <div className="p-5">
          <div className="mb-5 flex flex-wrap items-center gap-2.5">
            <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 transition focus-within:border-indigo-500/24 focus-within:shadow-[0_0_0_4px_rgba(99,102,241,0.08)]">
              <Search size={13} className="text-slate-500" />
              <input
                placeholder="Search resources..."
                className="w-full border-none bg-transparent text-[13px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none transition focus:border-indigo-500/24">
              <option>All Courses</option>
            </select>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none transition focus:border-indigo-500/24">
              <option>All Types</option>
            </select>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none transition focus:border-indigo-500/24">
              <option>All Status</option>
            </select>
            <div className="ml-auto flex items-center gap-2.5">
              <button className="inline-flex items-center gap-2 rounded-[10px] border border-transparent px-4 py-2 text-[13px] font-medium text-slate-400 transition hover:bg-[#1e293b] hover:text-slate-100">
                Reset
              </button>
              <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
                Apply Filters
              </button>
            </div>
          </div>

          <div className="mb-3 font-mono text-[12px] text-slate-500">
            Showing 1 – 10 of 8,459 resources
            <span className="float-right">
              Sort by: <strong className="text-slate-400">Latest Uploaded</strong>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse">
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
                    className="border-b border-[#233247] px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-slate-500"
                    key={head}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => (
                <tr className="transition hover:bg-white/[0.02]" key={r.name}>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#233247] font-mono text-[9px] font-semibold tracking-[0.03em] ${
                          r.ext === "DOCX"
                            ? "bg-[#f1f5f9] text-slate-700"
                            : r.ext === "ZIP"
                              ? "bg-[#f8fafc] text-slate-500"
                              : "bg-[#eef2ff] text-indigo-600"
                        }`}
                      >
                        {r.ext}
                      </div>
                      <div>
                        <div className="text-[13px] font-medium text-slate-100">
                          {r.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {r.size}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <span className="inline-flex items-center rounded-full border border-white/10 bg-[#1e293b] px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] text-slate-300">
                      {r.course}
                    </span>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#233247] bg-gradient-to-br from-indigo-500 to-indigo-700 text-[11px] font-semibold text-slate-100">
                        {r.uploader
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-[13px] font-medium text-slate-100">
                          {r.uploader}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {r.role}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 font-mono text-[12px] text-slate-500">
                    {r.time}
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 font-mono text-[13px] text-slate-100">
                    {r.downloads.toLocaleString()}
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <span
                      className={`inline-flex items-center rounded-full border px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] ${
                        r.status === "pending"
                          ? "border-white/10 bg-[#1e293b] text-slate-300"
                          : r.status === "approved"
                            ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-200"
                            : "border-white/5 bg-[#0f172a] text-slate-400"
                      }`}
                    >
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </span>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-1.5">
                      <button
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300"
                        title="View"
                      >
                        <Eye size={13} />
                      </button>
                      <button
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300"
                        title="Edit"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300"
                        title="More"
                      >
                        <MoreVertical size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#233247] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <span className="font-mono text-[12px] text-slate-500">
            Showing 1–10 of 8,459
          </span>
          <div className="flex items-center gap-1">
            <button
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition disabled:cursor-not-allowed disabled:opacity-30 hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300"
              disabled
            >
              ‹
            </button>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-mono text-white transition">
              1
            </button>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">
              2
            </button>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">
              3
            </button>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">
              4
            </button>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">
              5
            </button>
            <span className="px-1 text-[12px] text-slate-500">…</span>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">
              846
            </button>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">
              ›
            </button>
          </div>
          <div className="flex items-center gap-2 font-mono text-[12px] text-slate-500">
            Go to page
            <input
              defaultValue="1"
              className="w-11 rounded-[6px] border border-[#233247] bg-[#111827] px-1.5 py-1 text-center text-[12px] text-slate-100 outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
