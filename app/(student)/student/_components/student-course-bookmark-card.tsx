import Link from "next/link";
import { ChevronRight, Paperclip } from "lucide-react";

import type { StudentCourseBookmark } from "./student-course-data";

export function StudentCourseBookmarkCard({
  bookmark,
}: {
  bookmark: StudentCourseBookmark;
}) {
  const content = (
    <>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
        <Paperclip className="h-4 w-4" strokeWidth={2} />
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

      <span
        aria-hidden
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition group-hover:border-[var(--student-border-strong)] group-hover:bg-[var(--student-surface)]"
      >
        <ChevronRight className="h-[15px] w-[15px]" strokeWidth={2} />
      </span>
    </>
  );

  if (bookmark.href) {
    return (
      <Link
        href={bookmark.href}
        aria-label={`Open ${bookmark.title}`}
        className="group flex h-full gap-3.5 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] transition hover:border-[var(--student-border-strong)]"
      >
        {content}
      </Link>
    );
  }

  return (
    <article className="group flex h-full gap-3.5 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] transition hover:border-[var(--student-border-strong)]">
      {content}
    </article>
  );
}
