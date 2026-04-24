import Link from "next/link";
import {
  Users,
  BookOpen,
  Cpu,
  Crown,
  ClipboardList,
  Upload,
  Eye,
  Megaphone,
  UserCog,
  Wrench,
  BarChart2,
  Database,
  BrainCircuit,
  HardDrive,
  CreditCard,
  ArrowRight,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

const stats = [
  {
    label: "Total Users",
    value: "24,892",
    delta: "+4.2%",
    up: true,
    sub: "vs last month",
    icon: Users,
  },
  {
    label: "Resources",
    value: "8,459",
    delta: "+2.8%",
    up: true,
    sub: "vs last month",
    icon: BookOpen,
  },
  {
    label: "AI Tool Usage",
    value: "12,847",
    delta: "+12.5%",
    up: true,
    sub: "this week",
    icon: Cpu,
  },
  {
    label: "Premium Users",
    value: "3,721",
    delta: "+6.1%",
    up: true,
    sub: "vs last month",
    icon: Crown,
  },
  {
    label: "Pending Reviews",
    value: "142",
    delta: "↓3.4%",
    up: false,
    sub: "needs attention",
    icon: ClipboardList,
  },
] as const;

const quickActions = [
  { label: "Upload Resource", icon: Upload, href: "/admin/resources" },
  { label: "Review Submissions", icon: Eye, href: "/admin/submissions" },
  { label: "Create Announcement", icon: Megaphone, href: "/admin/posts" },
  { label: "Manage Users", icon: UserCog, href: "/admin/users" },
  { label: "Configure Tools", icon: Wrench, href: "/admin/tools" },
  { label: "View Analytics", icon: BarChart2, href: "/admin/analytics" },
] as const;

const recentSubmissions = [
  {
    title: "Data Structures Lecture Notes.pdf",
    user: "John Doe",
    role: "CS Student",
    type: "Lecture Notes",
    time: "2 hours ago",
    status: "pending",
  },
  {
    title: "MAT 201 Past Questions.zip",
    user: "Sarah Johnson",
    role: "Mathematics",
    type: "Past Questions",
    time: "5 hours ago",
    status: "pending",
  },
  {
    title: "Physics Lab Manual 2024.pdf",
    user: "Michael Chen",
    role: "Physics",
    type: "Lab Manual",
    time: "Yesterday",
    status: "approved",
  },
  {
    title: "CSC 203 Assignment 2 Solution.docx",
    user: "Emily Davis",
    role: "Computer Science",
    type: "Assignment",
    time: "2 days ago",
    status: "approved",
  },
  {
    title: "Chemistry Formulas Sheet.pdf",
    user: "Alex Thompson",
    role: "Chemistry",
    type: "Study Guide",
    time: "3 days ago",
    status: "rejected",
  },
] as const;

const systemStatus = [
  {
    name: "Database",
    sub: "Response time: 24ms",
    status: "Healthy",
    icon: Database,
  },
  {
    name: "AI Services",
    sub: "OpenAI API: Operational",
    status: "Healthy",
    icon: BrainCircuit,
  },
  {
    name: "File Storage",
    sub: "Usage: 68% of 1TB",
    status: "Healthy",
    icon: HardDrive,
  },
  {
    name: "Payment Gateway",
    sub: "Last transaction: 2 min ago",
    status: "Healthy",
    icon: CreditCard,
  },
] as const;

export default function AdminDashboard() {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-slate-100">
            Welcome back, Admin! 👋
          </h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Here&apos;s what&apos;s happening with your campus platform today.
          </p>
        </div>
        <span className="font-mono text-[13px] text-slate-500">{dateStr}</span>
      </div>

      <div className="mb-7 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
        {stats.map((s) => (
          <div
            className="rounded-[14px] border border-[#233247] bg-[#111827] p-[18px_20px] shadow-[0_12px_30px_rgba(0,0,0,0.22)] transition hover:-translate-y-px hover:border-indigo-500/24 hover:shadow-[0_18px_42px_rgba(0,0,0,0.28)]"
            key={s.label}
          >
            <div className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300">
              <s.icon size={16} />
            </div>
            <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-slate-400">
              {s.label}
            </div>
            <div className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.02em] text-slate-100">
              {s.value}
            </div>
            <div className="mt-2 flex items-center gap-1 font-mono text-[11px] text-slate-500">
              {s.up ? (
                <TrendingUp size={11} className="text-indigo-400" />
              ) : (
                <TrendingDown size={11} className="text-slate-500" />
              )}
              <span className={s.up ? "text-indigo-400" : "text-slate-500"}>
                {s.delta}
              </span>
              <span className="text-[11px] text-slate-500">&nbsp;{s.sub}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-5 grid gap-[18px] xl:grid-cols-[2fr_1fr]">
        <div className="rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl">
          <div className="flex flex-col gap-3 border-b border-[#233247] px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[14px] font-semibold text-slate-100">
                Platform Activity
              </div>
              <div className="mt-0.5 text-[12px] text-slate-500">
                User registrations and tool usage over the last 7 days
              </div>
            </div>
            <select className="min-w-[120px] rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 text-[12px] text-slate-300 outline-none">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
              <option>Last 90 Days</option>
            </select>
          </div>
          <div className="p-5">
            <div className="flex h-[180px] flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-[#233247] text-slate-500">
              <BarChart2 size={24} className="opacity-30" />
              <span className="font-mono text-[11px]">
                Connect a chart library (e.g. recharts) to render activity
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl">
          <div className="flex flex-col gap-3 border-b border-[#233247] px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[14px] font-semibold text-slate-100">
                Quick Actions
              </div>
              <div className="mt-0.5 text-[12px] text-slate-500">
                Frequently used admin tasks
              </div>
            </div>
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1 text-[12px] text-indigo-400 transition hover:text-indigo-300"
            >
              View All <ArrowRight size={11} />
            </Link>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
              {quickActions.map((a) => (
                <Link
                  href={a.href}
                  key={a.label}
                  className="flex flex-col items-center justify-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-[18px] text-center transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300">
                    <a.icon size={16} />
                  </div>
                  <span className="font-mono text-[11px] leading-[1.3] text-slate-400">
                    {a.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-[18px] xl:grid-cols-[2fr_1fr]">
        <div className="rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl">
          <div className="flex flex-col gap-3 border-b border-[#233247] px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[14px] font-semibold text-slate-100">
                Recent Submissions
              </div>
              <div className="mt-0.5 text-[12px] text-slate-500">
                Latest resource submissions awaiting review
              </div>
            </div>
            <Link
              href="/admin/submissions"
              className="inline-flex items-center gap-1 text-[12px] text-indigo-400 transition hover:text-indigo-300"
            >
              View All <ArrowRight size={11} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead>
                <tr>
                  {["Title", "Uploaded By", "Type", "Submitted", "Status"].map(
                    (head) => (
                      <th
                        key={head}
                        className="border-b border-[#233247] px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-slate-500"
                      >
                        {head}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {recentSubmissions.map((r) => (
                  <tr key={r.title} className="transition hover:bg-white/[0.02]">
                    <td className="border-b border-[#233247] px-4 py-3 text-[12px] font-medium text-slate-100 last:border-b-0">
                      {r.title}
                    </td>
                    <td className="border-b border-[#233247] px-4 py-3">
                      <div className="text-[12px] font-medium text-slate-100">
                        {r.user}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {r.role}
                      </div>
                    </td>
                    <td className="border-b border-[#233247] px-4 py-3">
                      <span className="inline-flex items-center rounded-full border border-white/10 bg-[#1e293b] px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] text-slate-300">
                        {r.type}
                      </span>
                    </td>
                    <td className="border-b border-[#233247] px-4 py-3 font-mono text-[12px] text-slate-500">
                      {r.time}
                    </td>
                    <td className="border-b border-[#233247] px-4 py-3">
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl">
          <div className="flex flex-col gap-3 border-b border-[#233247] px-5 py-[18px] sm:flex-row sm:items-center sm:justify-between">
            <div className="text-[14px] font-semibold text-slate-100">
              System Status
            </div>
            <span className="flex items-center gap-1.5 font-mono text-[11px] text-indigo-400 before:inline-block before:h-1.5 before:w-1.5 before:rounded-full before:bg-indigo-500 before:content-['']">
              All Systems Operational
            </span>
          </div>
          <div className="p-5">
            <div className="flex flex-col gap-3">
              {systemStatus.map((s) => (
                <div
                  className="flex items-center gap-3 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-3"
                  key={s.name}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300">
                    <s.icon size={15} />
                  </div>
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-slate-100">
                      {s.name}
                    </div>
                    <div className="mt-px font-mono text-[11px] text-slate-500">
                      {s.sub}
                    </div>
                  </div>
                  <span className="rounded-full border border-indigo-500/24 bg-[rgba(99,102,241,0.14)] px-2 py-[3px] font-mono text-[10px] tracking-[0.04em] text-indigo-300">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
