"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpDown,
  Bookmark,
  FolderOpen,
  Search,
  Share2,
  X,
} from "lucide-react";

import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentProfileSavedCard } from "./student-profile-saved-card";
import {
  STUDENT_PROFILE_SAVED_PAGE_SIZE,
  studentSavedItems,
  type StudentSavedItemKind,
} from "./student-profile-saved-data";

type SortOption =
  | "Latest saved"
  | "Oldest saved"
  | "Title A-Z"
  | "Title Z-A";

const sortOptions: SortOption[] = [
  "Latest saved",
  "Oldest saved",
  "Title A-Z",
  "Title Z-A",
];

export function StudentProfileSavedClient() {
  const [kindFilter, setKindFilter] = useState<"All Saved" | StudentSavedItemKind>(
    "All Saved",
  );
  const [sortBy, setSortBy] = useState<SortOption>("Latest saved");
  const [currentPage, setCurrentPage] = useState(1);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");

  const kindOptions = useMemo<Array<"All Saved" | StudentSavedItemKind>>(
    () => [
      "All Saved",
      ...Array.from(new Set(studentSavedItems.map((item) => item.kind))),
    ],
    [],
  );

  const verifiedCount = useMemo(
    () => studentSavedItems.filter((item) => item.verified).length,
    [],
  );

  const filteredItems = useMemo(() => {
    const filtered = studentSavedItems.filter((item) => {
      const query = search.trim().toLowerCase();
      const matchesKind = kindFilter === "All Saved" || item.kind === kindFilter;
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.course.toLowerCase().includes(query) ||
        item.kind.toLowerCase().includes(query) ||
        item.note.toLowerCase().includes(query);

      return matchesKind && matchesSearch;
    });

    return [...filtered].sort((left, right) => {
      if (sortBy === "Latest saved") {
        return (
          new Date(right.savedAtIso).getTime() - new Date(left.savedAtIso).getTime()
        );
      }

      if (sortBy === "Oldest saved") {
        return (
          new Date(left.savedAtIso).getTime() - new Date(right.savedAtIso).getTime()
        );
      }

      if (sortBy === "Title A-Z") {
        return left.title.localeCompare(right.title);
      }

      return right.title.localeCompare(left.title);
    });
  }, [kindFilter, search, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / STUDENT_PROFILE_SAVED_PAGE_SIZE),
  );

  const paginatedItems = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * STUDENT_PROFILE_SAVED_PAGE_SIZE;

    return filteredItems.slice(start, start + STUDENT_PROFILE_SAVED_PAGE_SIZE);
  }, [currentPage, filteredItems, totalPages]);

  const activeFilterCount =
    (kindFilter === "All Saved" ? 0 : 1) + (search.trim() ? 1 : 0);

  const cycleSort = () => {
    const currentIndex = sortOptions.indexOf(sortBy);
    const nextIndex = (currentIndex + 1) % sortOptions.length;
    setSortBy(sortOptions[nextIndex]);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setKindFilter("All Saved");
    setSearch("");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-5 pb-8">
      <section className="space-y-5 pt-1">
        <div className="flex items-center justify-between">
          <Link
            href="/student/profile"
            aria-label="Back to profile"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Toggle search"
              onClick={() => setShowSearch((value) => !value)}
              className={`inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border transition ${
                showSearch
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"
              }`}
            >
              <Search className="h-4 w-4" strokeWidth={2} />
            </button>

            <button
              type="button"
              aria-label="Share saved items"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
            >
              <Share2 className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
              Profile Library
            </span>

            <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
              Saved Items
            </h1>

            <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Your bookmarks, saved reads, and pinned study material in one calm,
              quick-access space.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(studentSavedItems.length)}
                label="saved"
              />
              <StudentCourseStatChip
                value={String(verifiedCount)}
                label="verified"
              />
              <StudentCourseStatChip value="Quick" label="access" />
            </div>
          </div>

          <Link
            href="/student/courses"
            className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
          >
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                <FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />
                Course Library
              </p>
              <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                Save more materials
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <Bookmark className="h-4 w-4" strokeWidth={2} />
            </span>
          </Link>

          <div className="flex flex-wrap gap-2">
            {kindOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setKindFilter(option);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition ${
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
            {kindFilter !== "All Saved" ? (
              <button
                type="button"
                onClick={() => {
                  setKindFilter("All Saved");
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-accent)] transition"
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
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-accent)] transition"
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
              placeholder="Search saved items"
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
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredItems.length} saved items found
          </p>

          <button
            type="button"
            onClick={() => {
              const currentIndex = sortOptions.indexOf(sortBy);
              const nextIndex = (currentIndex + 1) % sortOptions.length;
              setSortBy(sortOptions[nextIndex]);
              setCurrentPage(1);
            }}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]"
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
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No matching saved items
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Try another saved type or search keyword.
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
