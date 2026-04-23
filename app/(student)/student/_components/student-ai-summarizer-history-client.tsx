"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpDown, Search, Sparkles, X } from "lucide-react";

import { StudentAiSummarizerHistoryCard } from "./student-ai-summarizer-history-card";
import {
  STUDENT_AI_SUMMARIZER_HISTORY_PAGE_SIZE,
  studentAiSummarizerHistory,
} from "./student-ai-summarizer-history-data";
import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentCourseStatChip } from "./student-course-stat-chip";

type SourceFilter = "All" | "Text" | "PDF";

const sourceFilters: SourceFilter[] = ["All", "Text", "PDF"];

export function StudentAiSummarizerHistoryClient() {
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("All");
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const savedCount = useMemo(
    () =>
      studentAiSummarizerHistory.filter((item) => item.status === "Saved")
        .length,
    [],
  );

  const sourceCounts = useMemo(() => {
    return sourceFilters.reduce<Record<SourceFilter, number>>(
      (accumulator, filter) => {
        accumulator[filter] =
          filter === "All"
            ? studentAiSummarizerHistory.length
            : studentAiSummarizerHistory.filter(
                (item) => item.sourceType === filter,
              ).length;
        return accumulator;
      },
      { All: 0, Text: 0, PDF: 0 },
    );
  }, []);

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();

    return studentAiSummarizerHistory.filter((item) => {
      const matchesSource =
        sourceFilter === "All" || item.sourceType === sourceFilter;
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.inputPreview.toLowerCase().includes(query) ||
        item.summaryPreview.toLowerCase().includes(query);

      return matchesSource && matchesSearch;
    });
  }, [search, sourceFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredHistory.length / STUDENT_AI_SUMMARIZER_HISTORY_PAGE_SIZE,
    ),
  );

  const paginatedHistory = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * STUDENT_AI_SUMMARIZER_HISTORY_PAGE_SIZE;

    return filteredHistory.slice(
      start,
      start + STUDENT_AI_SUMMARIZER_HISTORY_PAGE_SIZE,
    );
  }, [currentPage, filteredHistory, totalPages]);

  function resetFilters() {
    setSourceFilter("All");
    setSearch("");
    setCurrentPage(1);
  }

  return (
    <div className="space-y-5 pb-8 pt-1">
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/student/tools/ai-note-summarizer"
            aria-label="Back to AI Note Summarizer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>

          <button
            type="button"
            aria-label="Toggle history search"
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
              Summary History
            </h1>
            <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Reopen your recent note summaries, PDF summaries, and saved study
              outputs without starting from scratch.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(studentAiSummarizerHistory.length)}
                label="summaries"
              />
              <StudentCourseStatChip value={String(savedCount)} label="saved" />
              <StudentCourseStatChip value="2" label="sources" />
            </div>
          </div>

          <Link
            href="/student/tools/ai-note-summarizer"
            className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
          >
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                AI Summarizer
              </p>
              <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                Create a new summary
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <Sparkles className="h-4 w-4" strokeWidth={2} />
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
                setCurrentPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition ${
                sourceFilter === filter
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"
              }`}
            >
              {filter}
              <span className="text-[10px] opacity-70">{sourceCounts[filter]}</span>
            </button>
          ))}

          {(sourceFilter !== "All" || search.trim()) ? (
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
                setCurrentPage(1);
              }}
              placeholder="Search summaries"
              className="w-full bg-transparent text-[14px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)]"
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/5 text-[var(--student-text-muted)]"
                aria-label="Clear history search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredHistory.length} summaries found
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]">
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Latest
          </span>
        </div>

        {paginatedHistory.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedHistory.map((item) => (
              <StudentAiSummarizerHistoryCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No summaries found
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Try another source type or search keyword.
            </p>
          </div>
        )}

        <StudentCourseResourcesPagination
          currentPage={Math.min(currentPage, totalPages)}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </section>
    </div>
  );
}
