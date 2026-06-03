import Link from "next/link";
import { BookCopy, Copy, RotateCcw } from "lucide-react";

import type { StudentFlashcardHistoryDeck } from "@/lib/student-flashcard-history";
import { StudentBackButton } from "../../student-back-button";
import { StudentCourseStatChip } from "../../student-course-stat-chip";

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
      <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function StudentFlashcardHistoryDetail({
  deck,
}: {
  deck: StudentFlashcardHistoryDeck;
}) {
  return (
    <div className="space-y-5 pb-8 pt-1">
      <div className="flex items-center justify-between gap-3">
        <StudentBackButton
          label="Back to flashcard history"
          href="/student/tools/flashcard-generator/history"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Copy flashcard deck"
          >
            <Copy className="h-4 w-4" strokeWidth={2} />
          </button>
          <Link
            href="/student/tools/flashcard-generator"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
            aria-label="Generate another flashcard deck"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2} />
          </Link>
        </div>
      </div>

      <section className="space-y-4">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            Flashcard Deck
          </span>

          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            {deck.title}
          </h1>

          <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--student-text-muted)]">
            {deck.description}
          </p>

          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--student-text-muted)]">
            {deck.createdAt}
            <span className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--student-text-soft)]" />
            {deck.sourceName}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <StudentCourseStatChip value={String(deck.cardCount)} label="cards" />
            <StudentCourseStatChip value={deck.difficulty} label="level" />
            <StudentCourseStatChip value={deck.sourceType} label="source" />
          </div>
        </div>
      </section>

      <DetailSection title="Source">
        <div className="flex items-start gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <BookCopy className="h-4.5 w-4.5" strokeWidth={2.1} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-[13px] font-semibold text-[var(--student-text)]">
              {deck.sourceName}
            </p>
            <p className="mt-1 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
              {deck.sourceType} source - {deck.style}
            </p>
          </div>
        </div>
      </DetailSection>

      <DetailSection title="Cards">
        <div className="space-y-3">
          {deck.cards.map((card, index) => (
            <article
              key={card.id}
              className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--student-accent)]">
                  Card {index + 1}
                </span>
                <span className="text-[11px] text-[var(--student-text-muted)]">
                  {deck.style}
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)]">
                    Front
                  </p>
                  <p className="mt-2 text-[14px] leading-6 text-[var(--student-text)]">
                    {card.front}
                  </p>
                </div>
                <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)]">
                    Back
                  </p>
                  <p className="mt-2 text-[14px] leading-6 text-[var(--student-text)]">
                    {card.back}
                  </p>
                </div>
              </div>

              {card.hint ? (
                <p className="mt-3 rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-2 text-[12.5px] leading-5 text-[var(--student-text)]">
                  {card.hint}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      </DetailSection>
    </div>
  );
}
