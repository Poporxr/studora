"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  GraduationCap,
  MoreVertical,
  Plus,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  UserCog,
  UserRoundX,
  Users,
} from "lucide-react";
import { AdminConfirmModal } from "../_components/AdminConfirmModal";

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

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
    label: "Students",
    value: "23,719",
    delta: "95.3%",
    up: true,
    sub: "enrolled users",
    icon: GraduationCap,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
  {
    label: "Lecturers",
    value: "1,023",
    delta: "4.1%",
    up: true,
    sub: "teaching accounts",
    icon: UserCog,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Admins",
    value: "150",
    delta: "0.6%",
    up: true,
    sub: "platform operators",
    icon: ShieldCheck,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Suspended",
    value: "87",
    delta: "2.3%",
    up: false,
    sub: "needs review",
    icon: UserRoundX,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
] as const;

const users = [
  {
    id: "USR-200",
    name: "Dominic Okafor",
    email: "dominic.okafor@student.edu.ng",
    role: "Student",
    roleTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    faculty: "Computer Science",
    unit: "CSC 203",
    joined: "Apr 28, 2024",
    lastActive: "Active now",
    activityTone: "bg-emerald-400",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
  },
  {
    id: "USR-184",
    name: "Sarah Johnson",
    email: "sjohnson@student.edu.ng",
    role: "Student",
    roleTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    faculty: "Mathematics",
    unit: "MAT 201",
    joined: "Apr 27, 2024",
    lastActive: "2 hours ago",
    activityTone: "bg-emerald-400",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  },
  {
    id: "USR-117",
    name: "Dr. Michael Chen",
    email: "m.chen@university.edu.ng",
    role: "Lecturer",
    roleTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    faculty: "Physics",
    unit: "PHY 101",
    joined: "Mar 15, 2023",
    lastActive: "1 day ago",
    activityTone: "bg-amber-400",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
  },
  {
    id: "USR-166",
    name: "Emily Davis",
    email: "edavis@student.edu.ng",
    role: "Student",
    roleTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    faculty: "Computer Science",
    unit: "CSC 203",
    joined: "Apr 26, 2024",
    lastActive: "3 days ago",
    activityTone: "bg-amber-400",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
  },
  {
    id: "USR-103",
    name: "Prof. Alex Thompson",
    email: "a.thompson@university.edu.ng",
    role: "Lecturer",
    roleTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    faculty: "Chemistry",
    unit: "CHM 101",
    joined: "Jan 10, 2023",
    lastActive: "5 hours ago",
    activityTone: "bg-emerald-400",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
  },
  {
    id: "USR-154",
    name: "Lisa Wang",
    email: "lisa.wang@university.edu.ng",
    role: "Teaching Assistant",
    roleTone: "border-sky-500/18 bg-sky-500/14 text-sky-200",
    faculty: "Mathematics",
    unit: "MAT 201",
    joined: "Feb 14, 2024",
    lastActive: "2 days ago",
    activityTone: "bg-amber-400",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fde68a,#60a5fa)] text-slate-900",
  },
  {
    id: "USR-089",
    name: "James Wilson",
    email: "james.wilson@student.edu.ng",
    role: "Student",
    roleTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    faculty: "Civil Engineering",
    unit: "CIV 301",
    joined: "Apr 22, 2024",
    lastActive: "1 week ago",
    activityTone: "bg-rose-400",
    status: "Suspended",
    statusTone: "border-rose-500/18 bg-rose-500/14 text-rose-200",
    avatarTone: "bg-[linear-gradient(135deg,#e2e8f0,#f59e0b)] text-slate-900",
  },
  {
    id: "USR-061",
    name: "Dr. Fatima Ali",
    email: "f.ali@university.edu.ng",
    role: "Lecturer",
    roleTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    faculty: "Biology",
    unit: "BIO 201",
    joined: "Sep 05, 2022",
    lastActive: "4 hours ago",
    activityTone: "bg-emerald-400",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
  },
  {
    id: "USR-045",
    name: "Nathan Okeke",
    email: "nathan.okeke@student.edu.ng",
    role: "Student",
    roleTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    faculty: "Computer Science",
    unit: "CSC 101",
    joined: "Apr 29, 2024",
    lastActive: "Never logged in",
    activityTone: "bg-slate-500",
    status: "Inactive",
    statusTone: "border-slate-500/18 bg-slate-500/10 text-slate-300",
    avatarTone: "bg-[linear-gradient(135deg,#86efac,#166534)] text-white",
  },
] as const;

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

export default function AdminUsers() {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Users
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage and monitor all platform users.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Users
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            Add User
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                    stat.up
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {stat.up ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
                  {stat.delta}
                </span>
              </div>

              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:flex-nowrap">
                <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
                  <Search size={15} className="shrink-0 text-slate-500" />
                  <input
                    placeholder="Search users..."
                    className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <SelectFilter label="All Roles" />
                  <SelectFilter label="All Status" />
                  <SelectFilter label="All Faculties" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-visible">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[34%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  User
                </th>
                <th className="w-[16%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Role
                </th>
                <th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculty
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Joined
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[12%] border-b border-[#1a2238] pl-6 pr-5 py-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr
                  key={user.email}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${user.avatarTone}`}
                      >
                        {initials(user.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {user.name}
                          </div>
                          <span className="inline-flex rounded-full bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-violet-200">
                            {user.id}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${user.roleTone}`}
                    >
                      {user.role}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <div className="text-[12.5px] font-medium text-slate-100">
                      {user.faculty}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-slate-500">
                      {user.unit}
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-[12px] text-slate-400">
                    {user.joined}
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${user.statusTone}`}
                    >
                      {user.status}
                    </span>
                  </td>

                  <td className="pl-6 pr-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <Link
                        href={`/admin/users/${user.id.toLowerCase()}`}
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                      >
                        <Eye size={12.5} />
                      </Link>

                      <div
                        className="relative"
                        ref={openMenuId === user.id ? menuRef : null}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === user.id ? null : user.id,
                            )
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                        >
                          <MoreVertical size={12.5} />
                        </button>

                        {openMenuId === user.id ? (
                          <div className="absolute right-0 top-9 z-50 w-36 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                            <Link
                              href={`/admin/users/${user.id.toLowerCase()}`}
                              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                            >
                              View profile
                            </Link>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Edit user
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setConfirmAction({
                                  title: `Suspend ${user.name}?`,
                                  description:
                                    "This will pause the user's access to student tools, saved resources, and account activity until an admin restores access.",
                                  confirmLabel: "Suspend user",
                                  tone: "danger",
                                });
                              }}
                              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                            >
                              Suspend
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1">
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronLeft size={14} />
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]">
            1
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            2
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            3
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            4
          </button>
          <span className="px-1.5 text-[12px] text-slate-500">...</span>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            9
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <AdminConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "Confirm"}
        tone={confirmAction?.tone}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => setConfirmAction(null)}
      />
    </div>
  );
}
