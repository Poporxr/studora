import Link from "next/link";
import {
  Users,
  BookOpen,
  Crown,
  ClipboardList,
  Upload,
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
  MoreVertical,
  FileText,
  Archive,
  Cpu,
} from "lucide-react";
import { AdminDashboardClock } from "../_components/dashboard/AdminDashboardClock";
import { AdminPlatformActivityChart } from "../_components/dashboard/AdminPlatformActivityChart";

const stats = [
  {
    label: "Total Users",
    value: "24,892",
    delta: "4.2%",
    up: true,
    sub: "vs last month",
    icon: Users,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Resources",
    value: "8,459",
    delta: "2.8%",
    up: true,
    sub: "vs last month",
    icon: BookOpen,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "AI Tool Usage",
    value: "12,847",
    delta: "12.5%",
    up: true,
    sub: "this week",
    icon: Wrench,
    iconBg: "bg-indigo-500/10 border-indigo-500/20 text-indigo-300",
  },
  {
    label: "Premium Users",
    value: "3,721",
    delta: "6.1%",
    up: true,
    sub: "vs last month",
    icon: Crown,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Pending Reviews",
    value: "142",
    delta: "3.4%",
    up: false,
    sub: "needs attention",
    icon: ClipboardList,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
] as const;

const quickActions = [
  { label: "Upload Resource", icon: Upload, href: "/admin/resources", iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300" },
  { label: "Review Submissions", icon: ClipboardList, href: "/admin/submissions", iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300" },
  { label: "Create Announcement", icon: Megaphone, href: "/admin/updates", iconBg: "bg-orange-500/10 border-orange-500/20 text-orange-300" },
  { label: "Manage Users", icon: UserCog, href: "/admin/users", iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300" },
  { label: "Configure Tools", icon: Cpu, href: "/admin/tools", iconBg: "bg-indigo-500/10 border-indigo-500/20 text-indigo-300" },
  { label: "View Analytics", icon: BarChart2, href: "/admin/dashboard", iconBg: "bg-sky-500/10 border-sky-500/20 text-sky-300" },
] as const;

const recentSubmissions = [
  { title: "Data Structures Lecture Notes.pdf", user: "John Doe", role: "CS Student", type: "Lecture Notes", time: "2 hours ago", status: "Pending", ext: "PDF", extBg: "bg-rose-500/10 border-rose-500/20 text-rose-300", typeBg: "bg-violet-500/10 border-violet-500/20 text-violet-200", statusBg: "bg-amber-500/10 border-amber-500/20 text-amber-200" },
  { title: "MAT 201 Past Questions.zip", user: "Sarah Johnson", role: "Mathematics", type: "Past Questions", time: "5 hours ago", status: "Pending", ext: "ZIP", extBg: "bg-blue-500/10 border-blue-500/20 text-blue-300", typeBg: "bg-blue-500/10 border-blue-500/20 text-blue-200", statusBg: "bg-amber-500/10 border-amber-500/20 text-amber-200" },
  { title: "Physics Lab Manual 2024.pdf", user: "Michael Chen", role: "Physics", type: "Lab Manual", time: "Yesterday", status: "Approved", ext: "PDF", extBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300", typeBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-200", statusBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-200" },
  { title: "CSC 203 Assignment 2 Solution.docx", user: "Emily Davis", role: "Computer Science", type: "Assignment", time: "2 days ago", status: "Approved", ext: "DOC", extBg: "bg-violet-500/10 border-violet-500/20 text-violet-300", typeBg: "bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-200", statusBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-200" },
  { title: "Chemistry Formulas Sheet.pdf", user: "Alex Thompson", role: "Chemistry", type: "Study Guide", time: "3 days ago", status: "Rejected", ext: "PDF", extBg: "bg-rose-500/10 border-rose-500/20 text-rose-300", typeBg: "bg-amber-500/10 border-amber-500/20 text-amber-200", statusBg: "bg-rose-500/10 border-rose-500/20 text-rose-200" },
] as const;

const systemStatus = [
  { name: "Database", sub: "Response time: 24ms", icon: Database },
  { name: "AI Services", sub: "OpenAI API: Operational", icon: BrainCircuit },
  { name: "File Storage", sub: "Usage: 68% of 1TB", icon: HardDrive },
  { name: "Payment Gateway", sub: "Last transaction: 2 min ago", icon: CreditCard },
] as const;

const activityData = [
  { label: "Apr 24", newUsers: 2100, toolUsage: 1240 },
  { label: "Apr 25", newUsers: 3250, toolUsage: 1820 },
  { label: "Apr 26", newUsers: 2480, toolUsage: 1460 },
  { label: "Apr 27", newUsers: 2160, toolUsage: 1180 },
  { label: "Apr 28", newUsers: 2610, toolUsage: 1540 },
  { label: "Apr 29", newUsers: 2320, toolUsage: 1320 },
  { label: "Apr 30", newUsers: 3280, toolUsage: 1810 },
] as const;

export default function AdminDashboardPage() {
  return (
    <div className="mx-auto w-full max-w-[1180px] space-y-5">

      {/* ── Page header ── */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.03em] text-slate-50">
            Welcome back, Admin! 👋
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Here&apos;s what&apos;s happening with your campus platform today.
          </p>
        </div>
        <AdminDashboardClock />
      </div>

      {/* ── KPI strip — 5 cols, one line ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-5">
        {stats.map((s) => (
          <article
            key={s.label}
            className="group relative overflow-hidden rounded-[16px] border border-white/[0.06] bg-[linear-gradient(180deg,#0f172a_0%,#0b1120_100%)] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition hover:-translate-y-[1px] hover:border-violet-400/20"
          >
            {/* subtle glow */}
            <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-violet-500/10 blur-2xl group-hover:bg-violet-500/15" />

            {/* TOP ROW */}
            <div className="flex items-start justify-between">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">
                {s.label}
              </p>

              {/* small icon top-right */}
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-[8px] border ${s.iconBg}`}
              >
                <s.icon className="h-3.5 w-3.5" strokeWidth={2} />
              </div>
            </div>

            {/* VALUE + DELTA */}
            <div className="mt-2.5 flex items-end justify-between">
              <h3 className="text-[22px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                {s.value}
              </h3>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.up
                    ? "bg-emerald-500/10 text-emerald-300"
                    : "bg-amber-500/10 text-amber-300"
                  }`}
              >
                {s.up ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {s.delta}
              </span>
            </div>

            {/* SUBTEXT */}
            <p className="mt-1.5 text-[11px] text-slate-500">{s.sub}</p>
          </article>
        ))}
      </div>

      {/* ── Row 1: chart + right col ── */}
      <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.55fr)_minmax(360px,0.9fr)]">

        <AdminPlatformActivityChart data={activityData} />
        {/* Right col */}
          <div className="grid items-stretch gap-4 md:grid-cols-2 2xl:grid-cols-1">

          {/* Quick actions — 3-col compact grid */}
            <section className="flex h-full flex-col rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
            <div className="flex items-center justify-between border-b border-[#1a2238] px-4 py-3">
              <div>
                <h2 className="text-[13px] font-bold text-slate-50">Quick Actions</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Frequently used tasks</p>
              </div>
            </div>
              <div className="grid flex-1 grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-2">
                {quickActions.map((a) => (
                  <Link
                  key={a.label}
                  href={a.href}
                  className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-[12px] border border-[#1f2942] bg-[#111935] px-2.5 py-3 text-center transition hover:border-[#384979] hover:bg-[#131d3d]"
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-[9px] border ${a.iconBg}`}>
                    <a.icon size={14} strokeWidth={2} />
                  </div>
                  <span className="max-w-[9rem] text-[10.5px] font-medium leading-[1.35] text-slate-400">{a.label}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* System status */}
          <section className="flex h-full flex-col rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
            <div className="flex flex-col gap-2 border-b border-[#1a2238] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[13px] font-bold text-slate-50">System Status</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Core services and infrastructure</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                All Operational
              </span>
            </div>
            <div className="grid flex-1 gap-2 p-3 sm:grid-cols-2 2xl:grid-cols-1">
              {systemStatus.map((s) => (
                <div key={s.name} className="flex min-w-0 items-center gap-3 rounded-[12px] border border-[#1f2942] bg-[#111935] px-3.5 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-violet-500/16 bg-violet-500/10 text-violet-300">
                    <s.icon size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-slate-100">{s.name}</div>
                    <div className="truncate text-[11px] text-slate-500">{s.sub}</div>
                  </div>
                  <span className="hidden shrink-0 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 sm:inline-flex 2xl:hidden">
                    Healthy
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ── Row 2: submissions + system status ── */}
      <div className="grid gap-4">

        {/* Submissions table */}
        <section className="rounded-[16px] border border-[#1c2740] bg-[#0d1326]">
          <div className="flex items-center justify-between border-b border-[#1a2238] px-5 py-3.5">
            <div>
              <h2 className="text-[14px] font-bold text-slate-50">Recent Submissions</h2>
              <p className="mt-0.5 text-[12px] text-slate-500">Latest resource submissions awaiting review</p>
            </div>
            <Link href="/admin/submissions" className="inline-flex items-center gap-1 text-[12px] text-violet-300 hover:text-violet-200 transition">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          <div className="p-3.5">
            <div className="no-scrollbar overflow-x-auto rounded-[12px] border border-[#1a2238] bg-[#111935]">
              <table className="w-full min-w-[700px] border-collapse">
                <thead>
                  <tr>
                    {["Title", "Type", "Submitted", "Status", ""].map((h) => (
                      <th key={h} className="border-b border-[#1a2238] px-3.5 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-[#2d4060]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentSubmissions.map((r) => (
                    <tr key={r.title} className="border-b border-[#1a2238] last:border-0 hover:bg-white/[0.015] transition">
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border ${r.extBg}`}>
                            {r.ext === "ZIP" ? <Archive size={12} /> : <FileText size={12} />}
                          </div>
                          <span className="text-[12px] font-medium text-slate-100 line-clamp-1 max-w-[200px]">{r.title}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-3">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[9px] font-medium ${r.typeBg}`}>{r.type}</span>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[11px] text-slate-500">
                        {r.time
                          .replace(" hours ago", "h ago")
                          .replace(" hour ago", "h ago")
                          .replace(" days ago", "d ago")
                          .replace(" day ago", "d ago")
                          .replace("Yesterday", "Yday")}
                      </td>
                      <td className="px-3.5 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${r.statusBg}`}>{r.status}</span>
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <button className="text-[#2d4060] hover:text-slate-300 transition">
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
    </div>
  );
}
