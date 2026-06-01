"use client";

import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import { FlashcardPreview } from "./student-flashcard-generator-preview";
import type { FlashcardDeck } from "./student-flashcard-generator-types";

export function FlashcardResultView({
  activeIndex,
  deck,
  onBack,
  onNext,
  onPrev,
  onReset,
  onSelect,
  setShowBack,
  showBack,
}: {
  activeIndex: number;
  deck: FlashcardDeck;
  onBack: () => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onSelect: (index: number) => void;
  setShowBack: (value: boolean) => void;
  showBack: boolean;
}) {
  const activeCard = deck.cards[activeIndex];

  return (
    <div className="space-y-4 pb-6 pt-1">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to flashcard setup"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </button>

        <div className="min-w-0 text-center">
          <h1 className="truncate text-[17px] font-bold text-[var(--student-text)]">
            Flashcard Deck
          </h1>
          <p className="mt-0.5 max-w-[18rem] truncate text-[12px] text-[var(--student-text-muted)]">
            {deck.title}
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          aria-label="Generate another deck"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
        </button>
      </header>

      <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] border border-orange-400/20 bg-orange-500/10 text-orange-500 dark:text-orange-300">
            <BookOpenCheck className="h-5 w-5" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
              {deck.cards.length} cards • {deck.difficulty}
            </p>
            <h2 className="mt-1 text-[20px] font-semibold leading-tight text-[var(--student-text)]">
              {deck.title}
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-[var(--student-text-muted)]">
              {deck.description}
            </p>
          </div>
        </div>
      </section>

      <FlashcardPreview
        cards={deck.cards}
        activeIndex={activeIndex}
        showBack={showBack}
        setShowBack={setShowBack}
        onPrev={onPrev}
        onNext={onNext}
        style={deck.style}
      />

      {activeCard?.hint ? (
        <section className="rounded-[20px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-4 py-3">
          <div className="flex items-start gap-3">
            <Lightbulb className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--student-accent)]" />
            <p className="text-[13px] leading-6 text-[var(--student-text)]">
              {activeCard.hint}
            </p>
          </div>
        </section>
      ) : null}

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-[var(--student-accent)]" />
          <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
            Quick Review List
          </h2>
        </div>
        <div className="space-y-2.5">
          {deck.cards.map((card, index) => (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setShowBack(false);
                onSelect(index);
              }}
              className={`flex w-full items-start gap-3 rounded-[14px] border px-3.5 py-3 text-left transition ${
                index === activeIndex
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface-alt)] hover:border-[var(--student-accent-border)]"
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--student-accent)]" />
              <span className="line-clamp-2 text-[13px] font-medium leading-5 text-[var(--student-text)]">
                {card.front}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
