import Link from "next/link";
import {
  Bookmark,
  History,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";

import { StudentBackButton } from "../../student-back-button";

export function StudentAiSummarizerTopbar({
  showMoreMenu,
  onToggleMoreMenu,
  onReset,
}: {
  showMoreMenu: boolean;
  onToggleMoreMenu: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <StudentBackButton
        label="Back to tools"
        href="/student/tools"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
      />

      <div className="flex gap-2.5">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
        >
          <Bookmark className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="relative">
          <button
            type="button"
            aria-label="Open summarizer options"
            aria-expanded={showMoreMenu}
            onClick={onToggleMoreMenu}
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
              showMoreMenu
                ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
            }`}
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
          </button>

          {showMoreMenu ? (
            <div className="absolute right-0 top-12 z-20 w-[210px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_18px_42px_rgba(15,23,42,0.14)]">
              <Link
                href="/student/tools/ai-note-summarizer/history"
                className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
              >
                <History className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                History
              </Link>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
              >
                <Bookmark className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                Saved summaries
              </button>
              <button
                type="button"
                onClick={onReset}
                className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2} />
                Reset workspace
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
