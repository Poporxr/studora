"use client";

import Link from "next/link";
import { BookCopy, MoreHorizontal } from "lucide-react";

import type { StudentFlashcardHistoryDeck } from "@/lib/student-flashcard-history";

export function StudentFlashcardHistoryCard({
  deck,
}: {
  deck: StudentFlashcardHistoryDeck;
}) {
  return (
    <Link
      href={`/student/tools/flashcard-generator/history/${deck.id}`}
      className="block rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
          <BookCopy className="h-4.5 w-4.5" strokeWidth={2.1} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-[var(--student-surface-alt)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
                  {deck.sourceType}
                </span>
                <span className="inline-flex rounded-full bg-[var(--student-surface-alt)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
                  {deck.difficulty}
                </span>
              </div>

              <h2 className="mt-1.5 line-clamp-1 text-[14px] font-semibold tracking-tight text-[var(--student-text)]">
                {deck.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
              }}
              aria-label={`Open options for ${deck.title}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            >
              <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          <p className="mt-2 line-clamp-2 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
            {deck.description}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="inline-flex rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {deck.cardCount} cards
            </span>
            <span className="inline-flex rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {deck.createdAt}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
