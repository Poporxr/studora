"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  CheckSquare,
  MoreHorizontal,
  Trash2,
} from "lucide-react";

import type { StudentSavedQuizSession } from "./student-quiz-saved-data";

export function StudentQuizSavedCard({
  session,
}: {
  session: StudentSavedQuizSession;
}) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <Link
      href={`/student/tools/quiz-generator/saved/${session.id}`}
      className="block rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
          <CheckSquare className="h-4.5 w-4.5" strokeWidth={2.1} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-[var(--student-surface-alt)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
                  {session.course}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[9px] font-medium ${
                    session.status === "Passed"
                      ? "text-emerald-700 dark:text-emerald-300"
                      : session.status === "Unfinished"
                        ? "text-sky-700 dark:text-sky-300"
                        : "text-amber-700 dark:text-amber-300"
                  }`}
                >
                  <BadgeCheck className="h-3 w-3" strokeWidth={2} />
                  {session.status}
                </span>
              </div>

              <h2 className="mt-1.5 line-clamp-1 text-[14px] font-semibold tracking-tight text-[var(--student-text)]">
                {session.title}
              </h2>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  setShowMenu((value) => !value);
                }}
                aria-label={`Open options for ${session.title}`}
                aria-expanded={showMenu}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border transition ${
                  showMenu
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                    : "border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] hover:text-[var(--student-accent)]"
                }`}
              >
                <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
              </button>

              {showMenu ? (
                <div
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                  className="absolute right-0 top-9 z-20 w-[142px] rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_16px_34px_rgba(15,23,42,0.14)]"
                >
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[12px] font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                    Delete
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <p className="mt-2 line-clamp-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
            {session.summary}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              <Bookmark className="h-3 w-3" strokeWidth={2} />
              {session.score}%
            </span>
            <span className="inline-flex rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {session.attempted} attempted
            </span>
            <span className="inline-flex rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {session.createdAt}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
