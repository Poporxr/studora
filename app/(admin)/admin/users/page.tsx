import {
  Eye,
  Pencil,
  MoreVertical,
  Download,
  Plus,
  Users,
  GraduationCap,
  BookOpen,
  Crown,
  UserX,
  Search,
} from "lucide-react";

const stats = [
  { label: "Total Users", value: "24,892", delta: "+4.2%", up: true, icon: Users },
  { label: "Students", value: "23,719", delta: "95.3%", up: true, icon: GraduationCap },
  { label: "Lecturers", value: "1,023", delta: "4.1%", up: true, icon: BookOpen },
  { label: "Admins", value: "150", delta: "0.6%", up: true, icon: Crown },
  { label: "Suspended", value: "87", delta: "↓2.3%", up: false, icon: UserX },
] as const;

const users = [
  { name: "Dominic Okafor", email: "dominic.okafor@student.edu.ng", role: "Student", faculty: "Computer Science", course: "CSC 203", joined: "Apr 28, 2024", lastActive: "Active now", status: "active" },
  { name: "Sarah Johnson", email: "sjohnson@student.edu.ng", role: "Student", faculty: "Mathematics", course: "MAT 201", joined: "Apr 27, 2024", lastActive: "2 hours ago", status: "active" },
  { name: "Dr. Michael Chen", email: "m.chen@university.edu.ng", role: "Lecturer", faculty: "Physics", course: "PHY 101", joined: "Mar 15, 2023", lastActive: "1 day ago", status: "active" },
  { name: "Emily Davis", email: "edavis@student.edu.ng", role: "Student", faculty: "Computer Science", course: "CSC 203", joined: "Apr 26, 2024", lastActive: "3 days ago", status: "active" },
  { name: "Prof. Alex Thompson", email: "a.thompson@university.edu.ng", role: "Lecturer", faculty: "Chemistry", course: "CHM 101", joined: "Jan 10, 2023", lastActive: "5 hours ago", status: "active" },
  { name: "Lisa Wang", email: "lisa.wang@university.edu.ng", role: "Teaching Assistant", faculty: "Mathematics", course: "MAT 201", joined: "Feb 14, 2024", lastActive: "2 days ago", status: "active" },
  { name: "James Wilson", email: "james.wilson@student.edu.ng", role: "Student", faculty: "Civil Engineering", course: "CIV 301", joined: "Apr 22, 2024", lastActive: "1 week ago", status: "suspended" },
  { name: "Dr. Fatima Ali", email: "f.ali@university.edu.ng", role: "Lecturer", faculty: "Biology", course: "BIO 201", joined: "Sep 05, 2022", lastActive: "4 hours ago", status: "active" },
  { name: "Nathan Okeke", email: "nathan.okeke@student.edu.ng", role: "Student", faculty: "Computer Science", course: "CSC 101", joined: "Apr 29, 2024", lastActive: "Never logged in", status: "inactive" },
] as const;

export default function AdminUsers() {
  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-100">Users</h1>
          <p className="mt-1 text-[13px] text-slate-400">Manage and monitor all platform users.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-4 py-2 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)]"><Download size={14} /> Export Users</button>
          <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"><Plus size={14} /> Add User</button>
        </div>
      </div>

      <div className="mb-7 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[14px] border border-[#233247] bg-[#111827] p-[18px_20px] shadow-[0_12px_30px_rgba(0,0,0,0.22)] transition hover:-translate-y-px hover:border-indigo-500/24 hover:shadow-[0_18px_42px_rgba(0,0,0,0.28)]">
            <div className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300"><s.icon size={16} /></div>
            <div className="font-mono text-[11px] uppercase tracking-[0.04em] text-slate-400">{s.label}</div>
            <div className="mt-1 text-[26px] font-semibold leading-none tracking-[-0.02em] text-slate-100">{s.value}</div>
            <div className="mt-2 flex items-center gap-1 font-mono text-[11px] text-slate-500"><span className={s.up ? "text-slate-300" : "text-slate-500"}>{s.delta}</span></div>
          </div>
        ))}
      </div>

      <div className="rounded-[14px] border border-[#233247] bg-[#111827] shadow-[0_12px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl">
        <div className="p-5">
          <div className="mb-5 flex flex-wrap items-center gap-2.5">
            <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 transition focus-within:border-indigo-500/24 focus-within:shadow-[0_0_0_4px_rgba(99,102,241,0.08)]">
              <Search size={13} className="text-slate-500" />
              <input placeholder="Search users..." className="w-full border-none bg-transparent text-[13px] text-slate-100 outline-none placeholder:text-slate-500" />
            </div>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none"><option>All Roles</option><option>Student</option><option>Lecturer</option><option>Admin</option></select>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none"><option>All Status</option><option>Active</option><option>Suspended</option><option>Inactive</option></select>
            <select className="min-w-[130px] appearance-none rounded-[10px] border border-[#233247] bg-[#111827] px-3 py-2 pr-7 text-[13px] text-slate-300 outline-none"><option>All Faculties</option><option>Computer Science</option><option>Mathematics</option><option>Physics</option></select>
            <div className="ml-auto flex items-center gap-2.5">
              <button className="inline-flex items-center gap-2 rounded-[10px] border border-transparent px-4 py-2 text-[13px] font-medium text-slate-400 transition hover:bg-[#1e293b] hover:text-slate-100">Reset</button>
              <button className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 py-2 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">Apply Filters</button>
            </div>
          </div>
          <div className="mb-3 font-mono text-[12px] text-slate-500">Showing 1 – 10 of 24,892 users<span className="float-right">Sort by: <strong className="text-slate-400">Recently Joined</strong></span></div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse">
            <thead>
              <tr>{["User", "Role", "Faculty", "Joined", "Last Active", "Status", "Actions"].map((head) => <th key={head} className="border-b border-[#233247] px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-slate-500">{head}</th>)}</tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.email} className="transition hover:bg-white/[0.02]">
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#233247] bg-gradient-to-br from-indigo-500 to-indigo-700 text-[11px] font-semibold text-slate-100">{u.name.split(" ").map((n) => n[0]).join("").replace(/[^A-Z]/g, "").slice(0, 2)}</div>
                      <div>
                        <div className="text-[13px] font-medium text-slate-100">{u.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <span className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 font-mono text-[10px] tracking-[0.05em] ${u.role === "Lecturer" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300" : u.role === "Teaching Assistant" ? "border-indigo-500/24 bg-[#eef2ff] text-indigo-600" : "border-[#233247] bg-white/[0.06] text-[#233247]"}`}>{u.role}</span>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="text-[12px] text-slate-100">{u.faculty}</div>
                    <div className="font-mono text-[11px] text-slate-500">{u.course}</div>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 font-mono text-[12px] text-slate-500">{u.joined}</td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-1.5"><span className={`h-[7px] w-[7px] rounded-full ${u.status === "active" ? "bg-indigo-500" : u.status === "suspended" ? "bg-slate-500" : "bg-slate-700"}`} /><span className="font-mono text-[12px] text-slate-500">{u.lastActive}</span></div>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <span className={`inline-flex items-center rounded-full border px-[9px] py-[3px] font-mono text-[11px] font-medium tracking-[0.03em] ${u.status === "active" ? "border-indigo-500/24 bg-[rgba(99,102,241,0.14)] text-indigo-300" : u.status === "suspended" ? "border-white/6 bg-white/[0.04] text-slate-500" : "border-[#233247] bg-transparent text-slate-600"}`}>{u.status.charAt(0).toUpperCase() + u.status.slice(1)}</span>
                  </td>
                  <td className="border-b border-[#233247] px-4 py-3 text-[13px] align-middle text-slate-100">
                    <div className="flex items-center gap-1.5">
                      <button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="View"><Eye size={13} /></button>
                      <button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="Edit"><Pencil size={13} /></button>
                      <button className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#233247] text-slate-500 transition hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300" title="More"><MoreVertical size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#233247] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <select className="rounded-[6px] border border-[#233247] bg-[#111827] px-2 py-1 font-mono text-[12px] text-slate-300 outline-none"><option>10</option><option>25</option><option>50</option></select>
            <span className="font-mono text-[12px] text-slate-500">per page</span>
          </div>
          <div className="flex items-center gap-1">
            {["‹","1","2","3","4","5","2,489","›"].map((label, index) => (
              <button key={label} disabled={index===0} className={`${index===1 ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white" : "border-[#233247] text-slate-400 hover:border-indigo-500/24 hover:bg-[rgba(99,102,241,0.14)] hover:text-indigo-300"} inline-flex h-[30px] ${label==="2,489" ? "w-auto px-2" : "w-[30px]"} items-center justify-center rounded-[6px] border text-[12px] font-mono transition disabled:cursor-not-allowed disabled:opacity-30`}>{label}</button>
            ))}
          </div>
          <div className="flex items-center gap-2 font-mono text-[12px] text-slate-500">Go to page<input defaultValue="1" className="w-11 rounded-[6px] border border-[#233247] bg-[#111827] px-1.5 py-1 text-center text-[12px] text-slate-100 outline-none" /></div>
        </div>
      </div>
    </div>
  );
}
