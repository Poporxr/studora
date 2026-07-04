import Link from "next/link";
import {
  ChevronRight,
  Flame,
  FolderOpen,
  TrendingUp,
  UsersRound,
} from "lucide-react";

import type { StudentCourseSummary } from "./student-course-data";

const badgeColors = [
  "bg-violet-600",
  "bg-teal-600",
  "bg-amber-600",
  "bg-sky-600",
  "bg-rose-600",
  "bg-emerald-600",
];

function hashCourseCode(code: string) {
  return code.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
}

function getCourseBadgeColor(code: string) {
  return badgeColors[hashCourseCode(code) % badgeColors.length];
}

function formatCompactCount(value: number | undefined) {
  const count = value ?? 0;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(".0", "")}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(".0", "")}K`;
  return count.toLocaleString();
}

function formatBadgeCode(code: string) {
  const parts = code.trim().split(/\s+/);
  if (parts.length >= 2) return parts.slice(0, 2);
  const match = code.match(/^([a-zA-Z]+)(\d+)$/);
  return match ? [match[1], match[2]] : [code];
}

export function StudentMobileCourseCard({
  course,
}: {
  course: StudentCourseSummary;
}) {
  const badgeLines = formatBadgeCode(course.code);
  const trendTone = course.trend?.tone === "green" ? "green" : "orange";
  const TrendIcon = trendTone === "green" ? TrendingUp : Flame;

  const trendClasses =
    trendTone === "green"
      ? "border border-emerald-500/20 bg-emerald-500/[0.1] text-emerald-400"
      : "border border-amber-500/20 bg-amber-500/[0.1] text-amber-400";

  return (
    <Link
      href={course.href}
      className="group block rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-300 dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none dark:hover:border-white/[0.13] dark:hover:bg-[#1c1c20] dark:focus-visible:ring-white/20"
    >
      <div className="flex items-start gap-3.5">
        {/* Course badge */}
        <span
          className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[12px] px-1.5 text-center text-[9.5px] font-black leading-[1.2] text-white ring-1 ring-white/[0.12] ${getCourseBadgeColor(course.code)}`}
        >
          {badgeLines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {/* Course code */}
              <h3 className="truncate text-[13.5px] font-semibold text-slate-950 dark:text-white">
                {course.code}
              </h3>

              {/* Course title */}
              <p className="mt-0.5 line-clamp-2 text-[13px] leading-[1.5] text-slate-600 dark:text-white/55">
                {course.title}
              </p>

              {/* Metadata */}
              <p className="mt-1.5 text-[11px] text-slate-400 dark:text-white/30">
                {course.semester ?? "Current Semester"}
                {" · "}
                {course.department ?? course.level}
              </p>
            </div>

            <ChevronRight className="mt-0.5 h-[15px] w-[15px] shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 dark:text-white/20 dark:group-hover:text-white/50" />
          </div>

          {/* Stats row */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-white/40">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-[3px] dark:border-white/[0.07] dark:bg-white/[0.04]">
              <FolderOpen className="h-[11px] w-[11px]" strokeWidth={2} />
              {formatCompactCount(course.resources)} resources
            </span>

            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-[3px] dark:border-white/[0.07] dark:bg-white/[0.04]">
              <UsersRound className="h-[11px] w-[11px]" strokeWidth={2} />
              {formatCompactCount(course.activeStudents)} active
            </span>

            {course.trend ? (
              <span
                className={`inline-flex min-w-0 items-center gap-1 rounded-md px-2 py-[3px] ${trendClasses}`}
              >
                <TrendIcon className="h-[11px] w-[11px] shrink-0" strokeWidth={2.2} />
                <span className="max-w-[130px] truncate">{course.trend.title}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
