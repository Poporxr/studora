"use client";

import Link from "next/link";
import { ArrowUpDown, BookCopy, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { StudentFlashcardHistoryDeck } from "@/lib/student-flashcard-history";
import { StudentBackButton } from "../../student-back-button";
import { StudentCourseResourcesPagination } from "../../student-course-resources-pagination";
import { StudentCourseStatChip } from "../../student-course-stat-chip";
import { usePaginatedItems } from "../../use-paginated-items";
import { StudentFlashcardHistoryCard } from "./student-flashcard-history-card";

const PAGE_SIZE = 4;
type SourceFilter = "All" | "Text" | "Resource";
const sourceFilters: SourceFilter[] = ["All", "Text", "Resource"];

export function StudentFlashcardHistoryClient({
  decks,
}: {
  decks: StudentFlashcardHistoryDeck[];
}) {
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("All");
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");
  const totalCards = decks.reduce((total, deck) => total + deck.cardCount, 0);
  const resourceDecks = decks.filter((deck) => deck.sourceType === "Resource").length;

  const sourceCounts = useMemo(() => {
    return sourceFilters.reduce<Record<SourceFilter, number>>(
      (accumulator, filter) => {
        accumulator[filter] =
          filter === "All"
            ? decks.length
            : decks.filter((deck) => deck.sourceType === filter).length;
        return accumulator;
      },
      { All: 0, Text: 0, Resource: 0 },
    );
  }, [decks]);

  const filteredDecks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return decks.filter((deck) => {
      const matchesSource =
        sourceFilter === "All" || deck.sourceType === sourceFilter;
      const matchesSearch =
        !query ||
        deck.title.toLowerCase().includes(query) ||
        deck.description.toLowerCase().includes(query) ||
        deck.sourceName.toLowerCase().includes(query) ||
        deck.style.toLowerCase().includes(query);

      return matchesSource && matchesSearch;
    });
  }, [decks, search, sourceFilter]);

  const {
    paginatedItems,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(filteredDecks, PAGE_SIZE);

  function resetFilters() {
    setSourceFilter("All");
    setSearch("");
    resetPage();
  }

  return (
    <div className="space-y-5 pb-8 pt-1">
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <StudentBackButton
            label="Back to Flashcard Generator"
            href="/student/tools/flashcard-generator"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          />

          <button
            type="button"
            aria-label="Toggle flashcard history search"
            onClick={() => setShowSearch((value) => !value)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${
              showSearch
                ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"
            }`}
          >
            <Search className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
              AI Workspace
            </span>
            <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
              Flashcard Deck History
            </h1>
            <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Reopen generated flashcard decks, review source-based cards, and
              continue studying previous active recall sets.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip value={String(decks.length)} label="decks" />
              <StudentCourseStatChip value={String(totalCards)} label="cards" />
              <StudentCourseStatChip
                value={String(resourceDecks)}
                label="resources"
              />
            </div>
          </div>

          <Link
            href="/student/tools/flashcard-generator"
            className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
          >
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                <BookCopy className="h-3.5 w-3.5" strokeWidth={2} />
                Flashcard Generator
              </p>
              <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                Generate a new deck
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <BookCopy className="h-4 w-4" strokeWidth={2} />
            </span>
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {sourceFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => {
                setSourceFilter(filter);
                resetPage();
              }}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition ${
                sourceFilter === filter
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"
              }`}
            >
              {filter}
              <span className="text-[10px] opacity-70">
                {sourceCounts[filter]}
              </span>
            </button>
          ))}

          {sourceFilter !== "All" || search.trim() ? (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-[12px] font-medium text-[var(--student-accent)]"
            >
              Clear all
            </button>
          ) : null}
        </div>

        {showSearch ? (
          <label className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] focus-within:border-[var(--student-accent-border)]">
            <Search
              className="h-4 w-4 text-[var(--student-text-muted)]"
              strokeWidth={2}
            />
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Search flashcard decks"
              className="w-full bg-transparent text-[14px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)]"
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  resetPage();
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/5 text-[var(--student-text-muted)]"
                aria-label="Clear flashcard history search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredDecks.length} decks found
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]">
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Latest
          </span>
        </div>

        {paginatedItems.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedItems.map((deck) => (
              <StudentFlashcardHistoryCard key={deck.id} deck={deck} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No flashcard decks found
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Generate a flashcard deck or try another search keyword.
            </p>
          </div>
        )}

        <StudentCourseResourcesPagination
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </section>
    </div>
  );
}
