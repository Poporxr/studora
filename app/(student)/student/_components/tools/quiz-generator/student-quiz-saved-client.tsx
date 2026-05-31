"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, CheckSquare, Search, X } from "lucide-react";

import { StudentCourseResourcesPagination } from "../../student-course-resources-pagination";
import { StudentCourseStatChip } from "../../student-course-stat-chip";
import { StudentBackButton } from "../../student-back-button";
import { usePaginatedItems } from "../../use-paginated-items";
import { StudentQuizSavedCard } from "./student-quiz-saved-card";
import {
  STUDENT_SAVED_QUIZ_PAGE_SIZE,
  type StudentSavedQuizSession,
} from "./student-quiz-saved-data";

type StatusFilter = "All" | "Passed" | "Needs review" | "Unfinished";

const statusFilters: StatusFilter[] = ["All", "Passed", "Needs review", "Unfinished"];

export function StudentQuizSavedClient({
  sessions,
}: {
  sessions: StudentSavedQuizSession[];
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");
  const totalAttempted = sessions.reduce(
    (total, session) => total + session.attempted,
    0,
  );
  const totalPassed = sessions.reduce(
    (total, session) => total + session.passed,
    0,
  );
  const totalFailed = sessions.reduce(
    (total, session) => total + session.failed,
    0,
  );

  const statusCounts = useMemo(() => {
    return statusFilters.reduce<Record<StatusFilter, number>>(
      (accumulator, filter) => {
        accumulator[filter] =
          filter === "All"
            ? sessions.length
            : sessions.filter(
                (session) => session.status === filter,
              ).length;
        return accumulator;
      },
      { All: 0, Passed: 0, "Needs review": 0, Unfinished: 0 },
    );
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sessions.filter((session) => {
      const matchesStatus =
        statusFilter === "All" || session.status === statusFilter;
      const matchesSearch =
        !query ||
        session.title.toLowerCase().includes(query) ||
        session.course.toLowerCase().includes(query) ||
        session.sourceName.toLowerCase().includes(query) ||
        session.summary.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [search, sessions, statusFilter]);

  const {
    paginatedItems: paginatedSessions,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(filteredSessions, STUDENT_SAVED_QUIZ_PAGE_SIZE);

  function resetFilters() {
    setStatusFilter("All");
    setSearch("");
    resetPage();
  }

  return (
    <div className="space-y-5 pb-8 pt-1">
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <StudentBackButton
            label="Back to Quiz Generator"
            href="/student/tools/quiz-generator"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          />

          <button
            type="button"
            aria-label="Toggle quiz history search"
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
              Quiz Session History
            </h1>
            <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Review completed quizzes, unfinished attempts, missed questions,
              and generated practice history.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(totalAttempted)}
                label="attempted"
              />
              <StudentCourseStatChip value={String(totalPassed)} label="passed" />
              <StudentCourseStatChip value={String(totalFailed)} label="failed" />
            </div>
          </div>

          <Link
            href="/student/tools/quiz-generator"
            className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
          >
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                <CheckSquare className="h-3.5 w-3.5" strokeWidth={2} />
                Quiz Generator
              </p>
              <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                Generate a new quiz
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <CheckSquare className="h-4 w-4" strokeWidth={2} />
            </span>
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {statusFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => {
                setStatusFilter(filter);
                resetPage();
              }}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition ${
                statusFilter === filter
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"
              }`}
            >
              {filter}
              <span className="text-[10px] opacity-70">
                {statusCounts[filter]}
              </span>
            </button>
          ))}

          {(statusFilter !== "All" || search.trim()) ? (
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
              placeholder="Search quiz history"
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
                aria-label="Clear quiz history search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredSessions.length} sessions found
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]">
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Latest
          </span>
        </div>

        {paginatedSessions.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedSessions.map((session) => (
              <StudentQuizSavedCard key={session.id} session={session} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No quiz sessions found
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Generate a quiz session or try another search keyword.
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
