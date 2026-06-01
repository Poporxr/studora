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
  "bg-[var(--student-accent)]",
  "bg-teal-700",
  "bg-amber-600",
  "bg-sky-700",
  "bg-rose-700",
  "bg-violet-700",
];

function hashCourseCode(code: string) {
  return code.split("").reduce((total, character) => {
    return total + character.charCodeAt(0);
  }, 0);
}

function getCourseBadgeColor(code: string) {
  return badgeColors[hashCourseCode(code) % badgeColors.length];
}

function formatCompactCount(value: number | undefined) {
  const count = value ?? 0;

  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(".0", "")}M`;
  }

  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(".0", "")}K`;
  }

  return count.toLocaleString();
}

function formatBadgeCode(code: string) {
  const parts = code.trim().split(/\s+/);

  if (parts.length >= 2) {
    return parts.slice(0, 2);
  }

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
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-300"
      : "bg-orange-50 text-orange-700 dark:bg-amber-500/12 dark:text-amber-300";

  return (
    <Link
      href={course.href}
      className="group block rounded-[20px] border border-[var(--student-border-strong)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition hover:-translate-y-[1px] hover:border-[var(--student-accent-border)] hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] dark:border-white/15 dark:bg-[#070a0d] dark:shadow-[0_14px_34px_rgba(0,0,0,0.34)] dark:hover:border-[var(--student-accent-border)] dark:hover:bg-[#0b1016]"
    >
      <div className="flex items-start gap-3.5">
        <span
          className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[14px] px-1.5 text-center text-[10px] font-black leading-[1.1] text-white shadow-[0_14px_28px_rgba(15,23,42,0.18)] ring-1 ring-white/20 dark:shadow-[0_12px_24px_rgba(0,0,0,0.42)] ${getCourseBadgeColor(
            course.code,
          )}`}
        >
          {badgeLines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-extrabold leading-tight text-[var(--student-text)]">
                {course.code}
              </h3>

              <p className="mt-1 line-clamp-2 text-[13px] font-medium leading-5 text-[var(--student-text)]">
                {course.title}
              </p>

              <p className="mt-1.5 line-clamp-1 text-[11.5px] font-medium text-[var(--student-text-muted)]">
                {course.semester ?? "Current Semester"} /{" "}
                {course.department ?? course.level}
              </p>
            </div>

            <ChevronRight className="mt-1 h-4.5 w-4.5 shrink-0 text-[var(--student-text-soft)] transition group-hover:translate-x-0.5 group-hover:text-[var(--student-accent)]" />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] font-semibold text-[var(--student-text-muted)]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 dark:border-white/10 dark:bg-white/[0.04]">
              <FolderOpen
                className="h-3.5 w-3.5 text-[var(--student-accent)]"
                strokeWidth={2}
              />
              {formatCompactCount(course.resources)} resources
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 dark:border-white/10 dark:bg-white/[0.04]">
              <UsersRound
                className="h-3.5 w-3.5 text-[var(--student-accent)]"
                strokeWidth={2}
              />
              {formatCompactCount(course.activeStudents)} active
            </span>

            {course.trend ? (
              <span
                className={`inline-flex min-w-0 items-center gap-1 rounded-full border border-transparent px-2.5 py-1 text-[10.5px] font-bold dark:border-white/10 ${trendClasses}`}
              >
                <TrendIcon className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                <span className="max-w-[130px] truncate">
                  {course.trend.title}
                </span>
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
