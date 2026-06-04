"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, MessageCircle, Search, X } from "lucide-react";

import { StudentCourseResourcesPagination } from "../../student-course-resources-pagination";
import { StudentCourseStatChip } from "../../student-course-stat-chip";
import { StudentBackButton } from "../../student-back-button";
import { usePaginatedItems } from "../../use-paginated-items";
import { StudentPdfChatSavedCard } from "./student-pdf-chat-saved-card";
import {
  STUDENT_PDF_CHAT_SAVED_PAGE_SIZE,
  type StudentPdfChatSavedItem,
} from "./student-pdf-chat-saved-data";

type StatusFilter = "All" | "Saved" | "Completed";

const statusFilters: StatusFilter[] = ["All", "Saved", "Completed"];

export function StudentPdfChatSavedClient({
  savedChats,
}: {
  savedChats: StudentPdfChatSavedItem[];
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");
  const savedCount = savedChats.filter(
    (item) => item.status === "Saved",
  ).length;

  const totalQuestions = savedChats.reduce(
    (total, item) => total + item.questionCount,
    0,
  );

  const statusCounts = useMemo(() => {
    return statusFilters.reduce<Record<StatusFilter, number>>(
      (accumulator, filter) => {
        accumulator[filter] =
          filter === "All"
            ? savedChats.length
            : savedChats.filter((item) => item.status === filter)
                .length;
        return accumulator;
      },
      { All: 0, Saved: 0, Completed: 0 },
    );
  }, [savedChats]);

  const filteredSavedChats = useMemo(() => {
    const query = search.trim().toLowerCase();

    return savedChats.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.pdfName.toLowerCase().includes(query) ||
        item.course.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [savedChats, search, statusFilter]);

  const {
    paginatedItems: paginatedSavedChats,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(filteredSavedChats, STUDENT_PDF_CHAT_SAVED_PAGE_SIZE);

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
            label="Back to PDF Chat"
            href="/student/tools/pdf-chat"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          />

          <button
            type="button"
            aria-label="Toggle PDF chat search"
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
              Saved PDF Chats
            </h1>
            <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Reopen the PDF conversations you chose to keep, review answers,
              and continue studying from important documents.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(savedChats.length)}
                label="chats"
              />
              <StudentCourseStatChip value={String(savedCount)} label="saved" />
              <StudentCourseStatChip
                value={String(totalQuestions)}
                label="questions"
              />
            </div>
          </div>

          <Link
            href="/student/tools/pdf-chat"
            className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
          >
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />
                PDF Chat
              </p>
              <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                Start a new PDF chat
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <MessageCircle className="h-4 w-4" strokeWidth={2} />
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
              placeholder="Search PDF chats"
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
                aria-label="Clear PDF chat search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredSavedChats.length} saved chats found
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]">
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Latest
          </span>
        </div>

        {paginatedSavedChats.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedSavedChats.map((item) => (
              <StudentPdfChatSavedCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No saved PDF chats found
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Open a prepared resource with PDF Chat, then ask a question to save it here.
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
