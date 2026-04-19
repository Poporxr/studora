import { Download } from "lucide-react";

import type { StudentCourseResource } from "./student-course-data";
import { StudentCourseResourceThumb } from "./student-course-resource-thumb";

export function StudentCourseResourceCard({
  resource,
}: {
  resource: StudentCourseResource;
}) {
  return (
    <article className="flex h-full items-center gap-3.5 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-border-strong)]">
      <StudentCourseResourceThumb />

      <div className="min-w-0 flex-1">
        <span className="mb-1.5 inline-flex rounded-[5px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
          {resource.label}
        </span>

        <h3 className="line-clamp-2 text-[14px] font-medium leading-[1.35] text-[var(--student-text)]">
          {resource.title}
        </h3>

        <p className="mt-1 text-[12px] leading-relaxed text-[var(--student-text-muted)]">
          {resource.author} | {resource.addedAt}
          <br />
          {resource.downloads} | {resource.size}
        </p>
      </div>

      <button
        type="button"
        aria-label={`Download ${resource.title}`}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface)]"
      >
        <Download className="h-[15px] w-[15px]" strokeWidth={2} />
      </button>
    </article>
  );
}
