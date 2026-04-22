import { Bookmark, ChevronRight } from "lucide-react";

import type { StudentCourseBookmark } from "./student-course-data";

export function StudentCourseBookmarkCard({
  bookmark,
}: {
  bookmark: StudentCourseBookmark;
}) {
  return (
    <article className="flex h-full gap-3.5 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] transition hover:border-[var(--student-border-strong)]">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
        <Bookmark className="h-4 w-4" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <span className="inline-flex rounded-[5px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
          {bookmark.label}
        </span>

        <h3 className="mt-2 text-[14px] font-medium leading-[1.35] text-[var(--student-text)]">
          {bookmark.title}
        </h3>

        <p className="mt-1 text-[12px] text-[var(--student-text-muted)]">
          {bookmark.source} | {bookmark.savedAt}
        </p>

        <p className="mt-2 text-[12px] leading-6 text-[var(--student-text-muted)]">
          {bookmark.detail}
        </p>
      </div>

      <button
        type="button"
        aria-label={`Open ${bookmark.title}`}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface)]"
      >
        <ChevronRight className="h-[15px] w-[15px]" strokeWidth={2} />
      </button>
    </article>
  );
}
