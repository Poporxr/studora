"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  LibraryBig,
  MoreVertical,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

const stats = [
  {
    label: "Total Courses",
    value: "48",
    delta: "6.7%",
    up: true,
    sub: "active library",
    icon: BookOpen,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Enrolled Students",
    value: "18,420",
    delta: "4.8%",
    up: true,
    sub: "across courses",
    icon: Users,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
  {
    label: "Resources",
    value: "1,284",
    delta: "12.1%",
    up: true,
    sub: "attached files",
    icon: FileText,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Faculties",
    value: "7",
    delta: "0.0%",
    up: true,
    sub: "course groups",
    icon: LibraryBig,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Needs Review",
    value: "5",
    delta: "2.4%",
    up: false,
    sub: "content gaps",
    icon: GraduationCap,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
] as const;

const courses = [
  {
    code: "CSC 203",
    title: "Data Structures",
    faculty: "Computer Science",
    level: "200 Level",
    semester: "2nd Semester",
    students: "4,218",
    resources: "182",
    updated: "Apr 29, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
  },
  {
    code: "MAT 201",
    title: "Linear Algebra",
    faculty: "Mathematics",
    level: "200 Level",
    semester: "2nd Semester",
    students: "3,102",
    resources: "96",
    updated: "Apr 28, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  },
  {
    code: "PHY 101",
    title: "General Physics",
    faculty: "Physics",
    level: "100 Level",
    semester: "1st Semester",
    students: "2,781",
    resources: "124",
    updated: "Apr 26, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
  },
  {
    code: "CMP 201",
    title: "Computer Programming II",
    faculty: "Computer Science",
    level: "200 Level",
    semester: "1st Semester",
    students: "2,346",
    resources: "151",
    updated: "Apr 25, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
  },
  {
    code: "CHM 101",
    title: "Introductory Chemistry",
    faculty: "Chemistry",
    level: "100 Level",
    semester: "1st Semester",
    students: "1,902",
    resources: "78",
    updated: "Apr 24, 2026",
    status: "Review",
    statusTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    avatarTone: "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
  },
  {
    code: "BIO 201",
    title: "Cell Biology",
    faculty: "Biology",
    level: "200 Level",
    semester: "2nd Semester",
    students: "1,477",
    resources: "63",
    updated: "Apr 22, 2026",
    status: "Active",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
  },
  {
    code: "CIV 301",
    title: "Structural Analysis",
    faculty: "Civil Engineering",
    level: "300 Level",
    semester: "1st Semester",
    students: "986",
    resources: "44",
    updated: "Apr 19, 2026",
    status: "Draft",
    statusTone: "border-slate-500/18 bg-slate-500/10 text-slate-300",
    avatarTone: "bg-[linear-gradient(135deg,#e2e8f0,#f59e0b)] text-slate-900",
  },
] as const;

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

function courseHref(code: string) {
  return `/admin/courses/${code.toLowerCase().replace(/\s+/g, "")}`;
}

export default function AdminCoursesPage() {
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
            Courses
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage course records, resources, enrollment, and content status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Courses
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <Plus size={14} />
            Add Course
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
                placeholder="Search courses..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <SelectFilter label="All Faculties" />
              <SelectFilter label="All Levels" />
              <SelectFilter label="All Status" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Course
                </th>
                <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Course Code
                </th>
                <th className="w-[18%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Faculty
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Level
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Resources
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[10%] border-b border-[#1a2238] pl-6 pr-5 py-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {courses.map((course) => (
                <tr
                  key={course.code}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${course.avatarTone}`}
                      >
                        {course.code.replace(/\s/g, "").slice(0, 3)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="truncate text-[12.5px] font-medium text-slate-100">
                            {course.title}
                          </div>
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {course.semester} · Updated {course.updated}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-[12px] text-slate-400">
                    <span className="inline-flex rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-violet-200">
                      {course.code}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <span className="inline-flex max-w-full items-center truncate rounded-full border border-sky-500/18 bg-sky-500/14 px-2.5 py-0.5 text-[10.5px] text-sky-200">
                      {course.faculty}
                    </span>
                  </td>

                  <td className="px-3 py-3.5 text-[12.5px] font-medium text-slate-100">
                    {course.level}
                  </td>

                  <td className="px-3 py-3.5 text-[12px] text-slate-400">
                    {course.resources}
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${course.statusTone}`}
                    >
                      {course.status}
                    </span>
                  </td>

                  <td className="pl-6 pr-5 py-3.5">
                    <div className="flex justify-end">
                      <div
                        className="relative"
                        ref={openMenuCode === course.code ? menuRef : null}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuCode((current) =>
                              current === course.code ? null : course.code,
                            )
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                          aria-label={`Open actions for ${course.title}`}
                          aria-expanded={openMenuCode === course.code}
                        >
                          <MoreVertical size={12.5} />
                        </button>

                        {openMenuCode === course.code ? (
                          <div className="absolute right-0 top-9 z-50 w-40 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                            <Link
                              href={courseHref(course.code)}
                              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                            >
                              View course
                            </Link>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Edit details
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Manage resources
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10">
                              Archive course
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
