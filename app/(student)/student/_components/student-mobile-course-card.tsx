import Link from "next/link";
import { Flame, FolderOpen, TrendingUp, UsersRound } from "lucide-react";

import type { StudentCourseSummary } from "./student-course-data";

const badgeColors = [
  "bg-indigo-600",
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
  const trendPillClasses =
    trendTone === "green"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-orange-200 bg-orange-50 text-orange-700";

  return (
    <Link
      href={course.href}
      className="group flex gap-3.5 border-b border-[var(--student-border)] px-4 py-3.5 transition-colors duration-150 hover:bg-[var(--student-surface-alt)]"
    >
      <span
        className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[11px] ${getCourseBadgeColor(course.code)} px-1.5 text-center text-[10px] font-semibold leading-[1.15] text-white`}
      >
        {badgeLines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[15px] font-semibold leading-snug text-[var(--student-text)]">
              {course.code}
            </span>
            <span className="mx-1.5 text-[var(--student-text-soft)]">.</span>
            <span className="text-[13px] text-[var(--student-text-muted)]">
              {course.semester ?? "Current Semester"}
            </span>
          </div>

          {course.trend ? (
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${trendPillClasses}`}
            >
              <TrendIcon className="h-3 w-3" strokeWidth={2} />
              <span className="hidden sm:inline">Trending</span>
            </span>
          ) : null}
        </div>

        <p className="mt-0.5 line-clamp-1 text-[14px] text-[var(--student-text-muted)]">
          {course.title}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--student-text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <FolderOpen className="h-[14px] w-[14px]" strokeWidth={1.9} />
            {formatCompactCount(course.resources)} resources
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UsersRound className="h-[14px] w-[14px]" strokeWidth={1.9} />
            {formatCompactCount(course.activeStudents)} active
          </span>
          <span className="line-clamp-1 text-[var(--student-text-soft)]">
            {course.department ?? course.level}
          </span>
        </div>

        {course.trend ? (
          <div
            className={`mt-2.5 flex items-start gap-2 rounded-[10px] border px-3 py-2 ${trendPillClasses}`}
          >
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/70">
              <TrendIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em]">
                Trending resource
              </p>
              <p className="mt-0.5 line-clamp-1 text-[12px] font-medium">
                {course.trend.title}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </Link>
  );
}
