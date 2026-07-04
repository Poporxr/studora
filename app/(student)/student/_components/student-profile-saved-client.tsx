"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  FolderOpen,
  Paperclip,
  Search,
  X,
} from "lucide-react";

import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentAccountMenuTrigger } from "./student-account-drawer";
import { StudentNotificationsTrigger } from "./student-notifications";
import { StudentProfileSavedCard } from "./student-profile-saved-card";
import { usePaginatedItems } from "./use-paginated-items";
import {
  STUDENT_PROFILE_SAVED_PAGE_SIZE,
  type StudentSavedItem,
  type StudentSavedItemKind,
} from "./student-profile-saved-data";

type SortOption =
  | "Latest clipped"
  | "Oldest clipped"
  | "Title A-Z"
  | "Title Z-A";

const sortOptions: SortOption[] = [
  "Latest clipped",
  "Oldest clipped",
  "Title A-Z",
  "Title Z-A",
];

export function StudentProfileSavedClient({
  initialItems,
}: {
  initialItems: StudentSavedItem[];
}) {
  const [kindFilter, setKindFilter] = useState<"All Clipped" | StudentSavedItemKind>(
    "All Clipped",
  );
  const [sortBy, setSortBy] = useState<SortOption>("Latest clipped");
  const [search, setSearch] = useState("");

  const kindOptions: Array<"All Clipped" | StudentSavedItemKind> = [
    "All Clipped",
    ...Array.from(new Set(initialItems.map((item) => item.kind))),
  ];

  const verifiedCount = initialItems.filter((item) => item.verified).length;

  const filteredItems = useMemo(() => {
    const filtered = initialItems.filter((item) => {
      const query = search.trim().toLowerCase();
      const matchesKind = kindFilter === "All Clipped" || item.kind === kindFilter;
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.course.toLowerCase().includes(query) ||
        item.kind.toLowerCase().includes(query) ||
        item.note.toLowerCase().includes(query);

      return matchesKind && matchesSearch;
    });

    return [...filtered].sort((left, right) => {
      if (sortBy === "Latest clipped") {
        return (
          new Date(right.savedAtIso).getTime() - new Date(left.savedAtIso).getTime()
        );
      }

      if (sortBy === "Oldest clipped") {
        return (
          new Date(left.savedAtIso).getTime() - new Date(right.savedAtIso).getTime()
        );
      }

      if (sortBy === "Title A-Z") {
        return left.title.localeCompare(right.title);
      }

      return right.title.localeCompare(left.title);
    });
  }, [initialItems, kindFilter, search, sortBy]);

  const {
    paginatedItems,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(filteredItems, STUDENT_PROFILE_SAVED_PAGE_SIZE);

  const activeFilterCount =
    (kindFilter === "All Clipped" ? 0 : 1) + (search.trim() ? 1 : 0);

  const cycleSort = () => {
    const currentIndex = sortOptions.indexOf(sortBy);
    const nextIndex = (currentIndex + 1) % sortOptions.length;
    setSortBy(sortOptions[nextIndex]);
    resetPage();
  };

  const clearFilters = () => {
    setKindFilter("All Clipped");
    setSearch("");
    resetPage();
  };

  return (
    <div className="space-y-5 bg-[var(--student-app-bg)] pb-8 pt-0 md:-mt-1">
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
            <h1 className="min-w-0 text-[30px] font-black leading-none tracking-tight text-[var(--student-text)] sm:text-[34px]">
            Clipped
          </h1>

          <div className="flex items-center gap-2.5 md:hidden">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
              iconClassName="h-[22px] w-[22px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-[var(--student-accent)]"
              srLabel="Open notifications"
            />

            <StudentAccountMenuTrigger
              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
              imageClassName="h-9 w-9 rounded-full object-cover"
              fallbackClassName="h-9 w-9 rounded-full"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="min-w-0">
            <p className="max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Your clipped resources and pinned study material in one calm,
              quick-access space.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(initialItems.length)}
                label="clipped"
              />
              <StudentCourseStatChip
                value={String(verifiedCount)}
                label="verified"
              />
              <StudentCourseStatChip value="Quick" label="access" />
            </div>
          </div>

          <label className="flex h-11 items-center gap-3 rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 transition focus-within:border-[var(--student-border-strong)] focus-within:ring-2 focus-within:ring-[var(--student-accent-border)]">
            <Search
              className="h-4 w-4 shrink-0 text-[var(--student-text-soft)]"
              strokeWidth={2}
            />
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Search clipped items"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  resetPage();
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]"
                aria-label="Clear clipped search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>

          <Link
            href="/student/courses"
            className="flex items-center justify-between gap-4 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3.5 transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
          >
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                <FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />
                Course Library
              </p>
              <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                Clip more materials
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-slate-950 text-white dark:bg-white dark:text-slate-950">
              <Paperclip className="h-4 w-4" strokeWidth={2} />
            </span>
          </Link>

          <div className="flex flex-wrap gap-2">
            {kindOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setKindFilter(option);
                  resetPage();
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition ${
                  kindFilter === option
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                    : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {kindFilter !== "All Clipped" ? (
              <button
                type="button"
                onClick={() => {
                  setKindFilter("All Clipped");
                  resetPage();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-accent)] transition"
              >
                {kindFilter}
                <X className="h-3 w-3" strokeWidth={2.5} />
              </button>
            ) : null}
            {search.trim() ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  resetPage();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-accent)] transition"
              >
                Search: {search.trim()}
                <X className="h-3 w-3" strokeWidth={2.5} />
              </button>
            ) : null}
          </div>

          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[12px] font-medium text-[var(--student-accent)]"
            >
              Clear all
            </button>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredItems.length} clipped items found
          </p>

          <button
            type="button"
            onClick={cycleSort}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            {sortBy}
          </button>
        </div>

        {paginatedItems.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedItems.map((item) => (
              <StudentProfileSavedCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No matching clipped items
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Try another clipped type or search keyword.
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
