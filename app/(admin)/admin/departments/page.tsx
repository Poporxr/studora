"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  MoreVertical,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

const stats = [
  {
    label: "Departments",
    value: "18",
    delta: "2 new",
    up: true,
    sub: "academic units",
    icon: Building2,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Courses",
    value: "48",
    delta: "6.7%",
    up: true,
    sub: "mapped courses",
    icon: BookOpen,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Students",
    value: "18,420",
    delta: "4.8%",
    up: true,
    sub: "department spread",
    icon: Users,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
  {
    label: "Resources",
    value: "1,284",
    delta: "12.1%",
    up: true,
    sub: "attached materials",
    icon: FileText,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Needs Review",
    value: "4",
    delta: "1.6%",
    up: false,
    sub: "metadata gaps",
    icon: GraduationCap,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
] as const;

const departments = [
  {
    code: "CSC",
    name: "Computer Science",
    faculty: "Faculty of Natural Sciences",
    head: "Dr. Sarah Johnson",
    courses: "12",
    students: "4,218",
    resources: "482",
    updated: "Apr 29, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
  },
  {
    code: "MAT",
    name: "Mathematics",
    faculty: "Faculty of Natural Sciences",
    head: "Prof. Alex Thompson",
    courses: "8",
    students: "3,102",
    resources: "216",
    updated: "Apr 28, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  },
  {
    code: "PHY",
    name: "Physics",
    faculty: "Faculty of Physical Sciences",
    head: "Dr. Michael Chen",
    courses: "6",
    students: "2,781",
    resources: "184",
    updated: "Apr 26, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
  },
  {
    code: "CHM",
    name: "Chemistry",
    faculty: "Faculty of Natural Sciences",
    head: "Dr. Adaeze Nwosu",
    courses: "5",
    students: "1,902",
    resources: "136",
    updated: "Apr 24, 2026",
    status: "Review",
    statusTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    avatarTone: "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
  },
  {
    code: "BIO",
    name: "Biology",
    faculty: "Faculty of Life Sciences",
    head: "Dr. Fatima Ali",
    courses: "7",
    students: "1,477",
    resources: "124",
    updated: "Apr 22, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
  },
  {
    code: "CIV",
    name: "Civil Engineering",
    faculty: "Faculty of Engineering",
    head: "Engr. James Wilson",
    courses: "4",
    students: "986",
    resources: "64",
    updated: "Apr 19, 2026",
    status: "Draft",
    statusTone: "border-slate-500/18 bg-slate-500/10 text-slate-300",
    avatarTone: "bg-[linear-gradient(135deg,#e2e8f0,#f59e0b)] text-slate-900",
  },
] as const;

function departmentHref(code: string) {
  return `/admin/departments/${code.toLowerCase()}`;
}

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

export default function AdminDepartmentsPage() {
  const [openMenuCode, setOpenMenuCode] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpenMenuCode(null);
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
            Departments
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage academic departments, course ownership, and faculty mapping.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Departments
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            Add Department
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
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                placeholder="Search departments..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <SelectFilter label="All Faculties" />
              <SelectFilter label="All Status" />
              <SelectFilter label="All Heads" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Department
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Code
                </th>
                <th className="w-[20%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculty
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Courses
                </th>
                <th className="w-[10%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Resources
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[10%] border-b border-[#1a2238] pl-6 pr-5 py-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {departments.map((department) => (
                <tr
                  key={department.code}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${department.avatarTone}`}
                      >
                        {department.code}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[12.5px] font-medium text-slate-100">
                          {department.name}
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          Updated {department.updated}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    <span className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-violet-200">
                      {department.code}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <span className="inline-flex max-w-full items-center truncate rounded-full border border-sky-500/18 bg-sky-500/14 px-2.5 py-0.5 text-[10.5px] text-sky-200">
                      {department.faculty}
                    </span>
                  </td>

                  <td className="px-3 py-3.5 text-[12px] text-slate-400">
                    {department.courses}
                  </td>

                  <td className="px-3 py-3.5 text-[12px] text-slate-400">
                    {department.resources}
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${department.statusTone}`}
                    >
                      {department.status}
                    </span>
                  </td>

                  <td className="pl-6 pr-5 py-3.5">
                    <div className="flex justify-end">
                      <div
                        className="relative"
                        ref={openMenuCode === department.code ? menuRef : null}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuCode((current) =>
                              current === department.code ? null : department.code,
                            )
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                          aria-label={`Open actions for ${department.name}`}
                          aria-expanded={openMenuCode === department.code}
                        >
                          <MoreVertical size={12.5} />
                        </button>

                        {openMenuCode === department.code ? (
                          <div className="absolute right-0 top-9 z-50 w-44 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                            <Link
                              href={departmentHref(department.code)}
                              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                            >
                              View department
                            </Link>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Edit department
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Manage courses
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10">
                              Archive department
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
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
