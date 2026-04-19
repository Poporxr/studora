import { Download } from "lucide-react";

import type { StudentCourseResource } from "./student-course-data";
import { StudentCourseResourceThumb } from "./student-course-resource-thumb";

export function StudentCourseResourceCard({
  resource,
}: {
  resource: StudentCourseResource;
}) {
  return (
    <article className="flex h-full items-center gap-3.5 rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white px-4 py-3.5 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition hover:border-slate-300">
      <StudentCourseResourceThumb />

      <div className="min-w-0 flex-1">
        <span className="mb-1.5 inline-flex rounded-[5px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-slate-500">
          {resource.label}
        </span>

        <h3 className="line-clamp-2 text-[14px] font-medium leading-[1.35] text-slate-900">
          {resource.title}
        </h3>

        <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
          {resource.author} | {resource.addedAt}
          <br />
          {resource.downloads} | {resource.size}
        </p>
      </div>

      <button
        type="button"
        aria-label={`Download ${resource.title}`}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-slate-300 hover:bg-white"
      >
        <Download className="h-[15px] w-[15px]" strokeWidth={2} />
      </button>
    </article>
  );
}
