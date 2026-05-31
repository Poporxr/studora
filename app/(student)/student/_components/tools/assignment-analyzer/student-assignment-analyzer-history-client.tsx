"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, ClipboardPen, Search, X } from "lucide-react";

import type { StudentAssignmentHistoryItem } from "@/lib/student-assignment-history";
import { StudentBackButton } from "../../student-back-button";
import { StudentCourseResourcesPagination } from "../../student-course-resources-pagination";
import { StudentCourseStatChip } from "../../student-course-stat-chip";
import { usePaginatedItems } from "../../use-paginated-items";
import { StudentAssignmentAnalyzerHistoryCard } from "./student-assignment-analyzer-history-card";

const PAGE_SIZE = 4;

export function StudentAssignmentAnalyzerHistoryClient({
  history,
}: {
  history: StudentAssignmentHistoryItem[];
}) {
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");
  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return history;

    return history.filter((item) => {
      return (
        item.title.toLowerCase().includes(query) ||
        item.courseCode.toLowerCase().includes(query) ||
        item.feedback?.toLowerCase().includes(query) ||
        item.inputPreview.toLowerCase().includes(query)
      );
    });
  }, [history, search]);
  const {
    paginatedItems,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(filteredHistory, PAGE_SIZE);

  return (
    <div className="space-y-5 pb-8 pt-1">
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <StudentBackButton
            label="Back to Assignment Analyzer"
            href="/student/tools/assignment-analyzer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          />

          <button
            type="button"
            aria-label="Toggle assignment history search"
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
              Assignment Analysis History
            </h1>
            <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Reopen assignment plans, structure breakdowns, reference guidance,
              and writing watch-outs generated from your briefs.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip value={String(history.length)} label="analyses" />
              <StudentCourseStatChip
                value={String(
                  history.filter((item) => item.includeReferences).length,
                )}
                label="with refs"
              />
              <StudentCourseStatChip value="Text" label="source" />
            </div>
          </div>

          <Link
            href="/student/tools/assignment-analyzer"
            className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
          >
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                <ClipboardPen className="h-3.5 w-3.5" strokeWidth={2} />
                Assignment Analyzer
              </p>
              <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                Analyze a new assignment
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <ClipboardPen className="h-4 w-4" strokeWidth={2} />
            </span>
          </Link>
        </div>
      </section>

      <section className="space-y-4">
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
              placeholder="Search assignment analyses"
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
                aria-label="Clear assignment analysis search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredHistory.length} analyses found
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]">
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Latest
          </span>
        </div>

        {paginatedItems.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedItems.map((item) => (
              <StudentAssignmentAnalyzerHistoryCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No assignment analyses found
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Analyze an assignment brief or try another search keyword.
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
