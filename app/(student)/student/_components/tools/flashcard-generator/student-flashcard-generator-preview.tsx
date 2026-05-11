"use client";

import { ArrowLeftRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { CardStyle, Flashcard } from "./student-flashcard-generator-types";

export function FlashcardPreview({
  cards,
  activeIndex,
  showBack,
  setShowBack,
  onPrev,
  onNext,
  style,
}: {
  cards: Flashcard[];
  activeIndex: number;
  showBack: boolean;
  setShowBack: (value: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
  style: CardStyle;
}) {
  const card = cards[activeIndex] ?? null;

  return (
    <div className="rounded-[22px] border border-[#d7def0] bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] p-4 shadow-[0_16px_34px_rgba(29,155,240,0.10)] sm:p-5 dark:border-[var(--student-border)] dark:bg-[linear-gradient(180deg,var(--student-surface-alt)_0%,var(--student-surface)_100%)] dark:shadow-none">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-[15px] font-semibold text-slate-900">Preview</h3>
          <p className="mt-1 text-[12px] text-slate-500">{style}</p>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-[12px] font-medium text-slate-500">
            Sample Card {cards.length === 0 ? 0 : activeIndex + 1} of {cards.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={cards.length <= 1}
              aria-label="Previous card"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-muted)] dark:text-[var(--student-text-muted)]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={cards.length <= 1}
              aria-label="Next card"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-muted)] dark:text-[var(--student-text-muted)]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_52px_minmax(0,1fr)] lg:items-center">
        <div className="relative overflow-hidden rounded-[20px] border border-[#232f57] bg-[linear-gradient(180deg,#1b2342_0%,#11182f_100%)] p-4 text-white shadow-[0_18px_34px_rgba(15,23,42,0.24)] sm:p-5 dark:border-[var(--student-accent-border)] dark:bg-[linear-gradient(180deg,rgba(29,155,240,0.16)_0%,var(--student-surface-muted)_100%)] dark:shadow-none">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-6 top-0 h-24 w-24 rounded-full bg-violet-500/16 blur-2xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/18 to-transparent" />
          </div>
          <span className="relative inline-flex rounded-full bg-violet-500/16 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-violet-100 ring-1 ring-violet-300/18">
            Front
          </span>
          <p className="relative mt-12 min-h-[96px] text-[18px] font-medium leading-8 text-white sm:min-h-[120px] sm:text-[22px]">
            {card?.front ?? "Generate flashcards to preview your study cards here."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowBack(!showBack)}
          disabled={!card}
          aria-label="Flip flashcard preview"
          className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-[var(--student-accent-border)] bg-white text-[var(--student-accent)] shadow-[0_10px_22px_rgba(29,155,240,0.12)] transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[var(--student-surface-muted)] dark:shadow-none"
        >
          <ArrowLeftRight className="h-4.5 w-4.5" strokeWidth={2.2} />
        </button>

        <div className="relative overflow-hidden rounded-[20px] border border-[#24344f] bg-[linear-gradient(180deg,#102c36_0%,#0f1d29_100%)] p-4 text-white shadow-[0_18px_34px_rgba(15,23,42,0.20)] sm:p-5 dark:border-emerald-400/20 dark:bg-[linear-gradient(180deg,rgba(16,185,129,0.14)_0%,var(--student-surface-muted)_100%)] dark:shadow-none">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-6 bottom-0 h-24 w-24 rounded-full bg-emerald-400/12 blur-2xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/18 to-transparent" />
          </div>
          <span className="relative inline-flex rounded-full bg-emerald-500/16 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-emerald-100 ring-1 ring-emerald-300/18">
            {showBack ? "Back" : "Answer"}
          </span>
          <p className="relative mt-8 min-h-[120px] text-[15px] leading-8 text-slate-100 sm:min-h-[140px] sm:text-[16px]">
            {showBack
              ? card?.back ?? "Your generated answers will appear here after you create cards."
              : "Tap the middle button to reveal the back of the card."}
          </p>
        </div>
      </div>
    </div>
  );
}
