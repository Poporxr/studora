import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { StudentCourseSummary } from "./student-course-data";

export function StudentMobileCourseCard({
  course,
}: {
  course: StudentCourseSummary;
}) {
  return (
    <Link
      href={course.href}
      className="group block h-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)] transition duration-200 hover:border-[var(--student-border-strong)] hover:shadow-[var(--student-shadow-lg)]"
    >
      <div className="min-w-0 px-4 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
                {course.level}
              </span>

              <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--student-text-muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--student-text-soft)]" />
                {course.resources} resources
              </span>
            </div>

            <h3 className="mt-2.5 text-[16px] font-semibold leading-[1.2] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-text)]">
              {course.code}
            </h3>

            <p className="mt-1 line-clamp-1 text-[13px] text-[var(--student-text-muted)]">
              {course.title}
            </p>
          </div>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition group-hover:bg-[var(--student-border)] group-hover:text-[var(--student-text)]">
            <ArrowRight className="h-3.5 w-3.5 rotate-[-45deg]" strokeWidth={2.4} />
          </div>
        </div>

        <div className="mt-3.5 space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--student-surface-alt)]">
            <div
              className="h-full rounded-full bg-[var(--student-accent)]"
              style={{ width: `${course.progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-[var(--student-text-muted)]">
              {course.progress}% complete
            </span>
            <span className="text-[12px] text-[var(--student-text-soft)]">Track progress</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
