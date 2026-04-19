import Link from "next/link";

import type { StudentExploreCourse } from "./student-course-data";

export function StudentExploreCourseCard({
  course,
}: {
  course: StudentExploreCourse;
}) {
  return (
    <Link
      href={course.href}
      className="group flex h-full items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3.5 shadow-[var(--student-shadow)] transition duration-200 hover:border-[var(--student-border-strong)] hover:shadow-[var(--student-shadow-lg)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-[1.2] tracking-tight text-[var(--student-text)]">
              {course.code}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
              {course.title}
            </p>
            <p className="mt-1.5 text-[12px] text-[var(--student-text-soft)]">{course.meta}</p>
          </div>

          <span className="inline-flex shrink-0 rounded-full bg-[var(--student-surface-alt)] px-3 py-1.5 text-[12px] font-semibold text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
            {course.badge}
          </span>
        </div>
      </div>
    </Link>
  );
}
