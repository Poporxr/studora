import Link from "next/link";

import type { StudentCourseResource } from "./student-course-data";
import { StudentCourseResourceThumb } from "./student-course-resource-thumb";
import { StudentResourceQuickActions } from "./student-resource-quick-actions";

export function StudentCourseResourceCard({
  resource,
}: {
  resource: StudentCourseResource;
}) {
  return (
    <article className="relative h-full rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3.5 pr-14 shadow-[var(--student-shadow)] transition hover:border-[var(--student-border-strong)]">
      <div className="absolute right-3 top-3">
        <StudentResourceQuickActions
          resourceId={resource.id}
          title={resource.title}
          fileUrl={resource.fileUrl}
          isBookmarked={resource.isBookmarked}
        />
      </div>

      <Link
        href={`/student/resource/${resource.id}`}
        className="flex h-full items-center gap-3.5"
      >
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
      </Link>
    </article>
  );
}
