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
      className="group block h-full overflow-hidden rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition duration-200 hover:border-slate-300 hover:shadow-[0_16px_30px_rgba(15,23,42,0.08)]"
    >
      <div className="min-w-0 px-4 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-700 ring-1 ring-slate-200">
                {course.level}
              </span>

              <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                {course.resources} resources
              </span>
            </div>

            <h3 className="mt-2.5 text-[16px] font-semibold leading-[1.2] tracking-tight text-slate-950 transition group-hover:text-slate-900">
              {course.code}
            </h3>

            <p className="mt-1 line-clamp-1 text-[13px] text-slate-500">
              {course.title}
            </p>
          </div>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-slate-200 group-hover:text-slate-800">
            <ArrowRight className="h-3.5 w-3.5 rotate-[-45deg]" strokeWidth={2.4} />
          </div>
        </div>

        <div className="mt-3.5 space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-700"
              style={{ width: `${course.progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-slate-700">
              {course.progress}% complete
            </span>
            <span className="text-[12px] text-slate-400">Track progress</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
