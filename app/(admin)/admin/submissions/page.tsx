import {
  Eye,
  MoreVertical,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  Filter,
  Search,
} from "lucide-react";

const stats = [
  { label: "Total Submissions", value: "1,284", delta: "+8.3%", up: true },
  { label: "Pending", value: "142", delta: "↓3.4%", up: false },
  { label: "Approved Today", value: "38", delta: "+12.0%", up: true },
  { label: "Rejected Today", value: "7", delta: "↓2.1%", up: false },
  { label: "Avg Review Time", value: "4.2h", delta: "↓18min", up: true },
] as const;

const submissions = [
  {
    title: "Data Structures Lecture Notes.pdf",
    course: "CSC 203",
    type: "Lecture Notes",
    uploader: "John Doe",
    role: "CS Student",
    size: "2.4 MB",
    submitted: "2 hours ago",
    status: "pending",
    ext: "PDF",
  },
  {
    title: "MAT 201 Past Questions.zip",
    course: "MAT 201",
    type: "Past Questions",
    uploader: "Sarah Johnson",
    role: "Mathematics",
    size: "5.1 MB",
    submitted: "5 hours ago",
    status: "pending",
    ext: "ZIP",
  },
  {
    title: "Physics Lab Manual 2024.pdf",
    course: "PHY 101",
    type: "Lab Manual",
    uploader: "Michael Chen",
    role: "Physics",
    size: "12.8 MB",
    submitted: "Yesterday",
    status: "approved",
    ext: "PDF",
  },
  {
    title: "CSC 203 Assignment 2 Solution.docx",
    course: "CSC 203",
    type: "Assignment",
    uploader: "Emily Davis",
    role: "Computer Science",
    size: "3.7 MB",
    submitted: "2 days ago",
    status: "approved",
    ext: "DOCX",
  },
  {
    title: "Chemistry Formulas Sheet.pdf",
    course: "CHM 101",
    type: "Study Guide",
    uploader: "Alex Thompson",
    role: "Chemistry",
    size: "1.2 MB",
    submitted: "3 days ago",
    status: "rejected",
    ext: "PDF",
  },
  {
    title: "Introduction to Algorithms.pptx",
    course: "CSC 203",
    type: "Lecture Slides",
    uploader: "Emily Davis",
    role: "Computer Science",
    size: "8.3 MB",
    submitted: "3 days ago",
    status: "rejected",
    ext: "PPTX",
  },
  {
    title: "BIO 201 Cell Biology Notes.pdf",
    course: "BIO 201",
    type: "Lecture Notes",
    uploader: "Dr. Fatima Ali",
    role: "Biology",
    size: "4.6 MB",
    submitted: "4 days ago",
    status: "approved",
    ext: "PDF",
  },
  {
    title: "CIV 301 Structural Analysis.docx",
    course: "CIV 301",
    type: "Assignment",
    uploader: "James Wilson",
    role: "Civil Engineering",
    size: "2.9 MB",
    submitted: "5 days ago",
    status: "pending",
    ext: "DOCX",
  },
] as const;

export default function AdminSubmissions() {
  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-100">Submissions</h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Review and moderate all incoming resource submissions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]">
            <Filter size={14} /> Bulk Actions
          </button>
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <CheckCircle size={14} /> Approve Selected
          </button>
        </div>
      </div>

      <div className="mb-7 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((s) => (
          <div className="rounded-[14px] border border-[#233247] bg-[#111827] p-[18px_20px] shadow-[0_12px_30px_rgba(0,0,0,0.22)] transition hover:-translate-y-px hover:border-indigo-500/24 hover:shadow-[0_18px_42px_rgba(0,0,0,0.28)]" key={s.label}>
            <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-slate-400">{s.label}</div>
            <div className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.02em] text-slate-100">{s.value}</div>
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

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[14px] border border-[#233247] bg-white/[0.03] px-5 py-3.5">
        <Clock size={15} className="text-slate-500" />
        <span className="text-[13px] text-slate-400">
          <strong className="text-slate-100">142 submissions</strong> are awaiting
          review. Oldest pending submission is{" "}
          <strong className="text-slate-300">3 days old</strong>.
        </span>
        <button className="ml-auto inline-flex items-center rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[12px] text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]">
          Review Oldest First
        </button>
      </div>

      <div className="rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl">
        <div className="p-5">
          <div className="mb-5 flex flex-wrap items-center gap-2.5">
            <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 transition focus-within:border-indigo-500/24 focus-within:shadow-[0_0_0_4px_rgba(99,102,241,0.08)]">
              <Search size={13} className="text-slate-500" />
              <input
                placeholder="Search by title or uploader..."
                className="w-full border-none bg-transparent text-[13px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none">
              <option>All Status</option>
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
            </select>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none">
              <option>All Types</option>
              <option>Lecture Notes</option>
              <option>Past Questions</option>
              <option>Assignment</option>
            </select>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none">
              <option>All Courses</option>
              <option>CSC 203</option>
              <option>MAT 201</option>
              <option>PHY 101</option>
            </select>
            <div className="ml-auto flex items-center gap-2.5">
              <button className="inline-flex items-center gap-2 rounded-[10px] border border-transparent px-4 py-2 text-[13px] font-medium text-slate-400 transition hover:bg-[#1e293b] hover:text-slate-100">Reset</button>
              <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">Apply Filters</button>
            </div>
          </div>
          <div className="mb-3 font-mono text-[12px] text-slate-500">
            Showing 1–10 of 1,284
            <span className="float-right">
              Sort by: <strong className="text-slate-400">Newest First</strong>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse">
            <thead>
              <tr>
                  <th className="border-b border-[#233247] px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-slate-500" style={{ width: 32 }}>
                  <input type="checkbox" className="accent-white" />
                </th>
                {[
                  "File",
                  "Course",
                  "Type",
                  "Submitted By",
                  "Submitted",
                  "Status",
                  "Actions",
                ].map((head) => (
                  <th className="border-b border-[#233247] px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-slate-500" key={head}>
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <tr className="transition hover:bg-white/[0.02]" key={s.title}>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <input type="checkbox" className="accent-white" />
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#233247] font-mono text-[9px] font-semibold tracking-[0.03em] ${s.ext === "DOCX" ? "bg-[#f1f5f9] text-slate-700" : s.ext === "ZIP" ? "bg-[#f8fafc] text-slate-500" : s.ext === "PPTX" ? "bg-[#eef2ff] text-indigo-600" : "bg-[#eef2ff] text-indigo-600"}`}>{s.ext}</div>
                      <div>
                        <div className="text-[13px] font-medium text-slate-100">{s.title}</div>
                        <div className="font-mono text-[11px] text-slate-500">{s.size}</div>
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <span className="inline-flex items-center rounded-full border border-white/10 bg-[#1e293b] px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] text-slate-300">{s.course}</span>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[12px] text-slate-400">
                    {s.type}
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#233247] bg-gradient-to-br from-indigo-500 to-indigo-700 text-[10px] font-semibold text-slate-100">
                        {s.uploader
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .replace(/[^A-Za-z]/g, "")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <div className="text-[13px] font-medium text-slate-100">{s.uploader}</div>
                        <div className="font-mono text-[11px] text-slate-500">{s.role}</div>
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 font-mono text-[12px] text-slate-500">
                    {s.submitted}
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <span className={`inline-flex items-center rounded-full border px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] ${s.status === "pending" ? "border-white/10 bg-[#1e293b] text-slate-300" : s.status === "approved" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-200" : "border-white/5 bg-[#0f172a] text-slate-400"}`}>
                      {s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                    </span>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-1.5">
                      <button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="View">
                        <Eye size={12} />
                      </button>
                      {s.status === "pending" ? (
                        <>
                        <button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="Approve">
                            <CheckCircle size={12} />
                          </button>
                        <button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="Reject">
                            <XCircle size={12} />
                          </button>
                        </>
                      ) : null}
                      <button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="More">
                        <MoreVertical size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#233247] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <span className="font-mono text-[12px] text-slate-500">Showing 1–10 of 1,284</span>
          <div className="flex items-center gap-1">
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition disabled:cursor-not-allowed disabled:opacity-30 hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" disabled>
              ‹
            </button>
            {[1, 2, 3, 4, 5].map((p) => (
              <button key={p} className={p === 1 ? "inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-mono text-white transition" : "inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300"}>
                {p}
              </button>
            ))}
            <span className="px-1 text-[12px] text-slate-500">…</span>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">129</button>
            <button className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[6px] border border-[#233247] text-[12px] font-mono text-slate-400 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300">›</button>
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
