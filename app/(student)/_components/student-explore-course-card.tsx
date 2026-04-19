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
      className="group flex h-full items-center gap-3 rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white px-4 py-3.5 shadow-[0_10px_26px_rgba(15,23,42,0.05)] transition duration-200 hover:border-slate-300 hover:shadow-[0_16px_34px_rgba(15,23,42,0.08)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-[1.2] tracking-tight text-slate-950">
              {course.code}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-slate-700">
              {course.title}
            </p>
            <p className="mt-1.5 text-[12px] text-slate-500">{course.meta}</p>
          </div>

          <span className="inline-flex shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-700 ring-1 ring-slate-200">
            {course.badge}
          </span>
        </div>
      </div>
    </Link>
  );
}
