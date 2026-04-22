"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpDown,
  Download,
  FolderOpen,
  Search,
  Share2,
  X,
} from "lucide-react";

import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentProfileDownloadCard } from "./student-profile-download-card";
import {
  STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE,
  studentDownloadedResources,
} from "./student-profile-downloads-data";

type SortOption =
  | "Latest downloaded"
  | "Oldest downloaded"
  | "Largest file"
  | "Smallest file";

const sortOptions: SortOption[] = [
  "Latest downloaded",
  "Oldest downloaded",
  "Largest file",
  "Smallest file",
];

function getSizeValue(size: string) {
  const numeric = Number.parseFloat(size);

  if (Number.isNaN(numeric)) {
    return 0;
  }

  if (size.toUpperCase().includes("KB")) {
    return numeric / 1024;
  }

  return numeric;
}

export function StudentProfileDownloadsClient() {
  const [fileTypeFilter, setFileTypeFilter] = useState("All File Types");
  const [sortBy, setSortBy] = useState<SortOption>("Latest downloaded");
  const [currentPage, setCurrentPage] = useState(1);
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");

  const fileTypeOptions = useMemo(
    () => [
      "All File Types",
      ...Array.from(
        new Set(studentDownloadedResources.map((resource) => resource.type)),
      ),
    ],
    [],
  );

  const totalStorage = useMemo(
    () =>
      studentDownloadedResources.reduce(
        (sum, resource) => sum + getSizeValue(resource.size),
        0,
      ),
    [],
  );

  const verifiedCount = useMemo(
    () => studentDownloadedResources.filter((resource) => resource.verified).length,
    [],
  );

  const filteredResources = useMemo(() => {
    const filtered = studentDownloadedResources.filter((resource) => {
      const query = search.trim().toLowerCase();
      const matchesType =
        fileTypeFilter === "All File Types" || resource.type === fileTypeFilter;
      const matchesSearch =
        !query ||
        resource.title.toLowerCase().includes(query) ||
        resource.course.toLowerCase().includes(query) ||
        resource.type.toLowerCase().includes(query);

      return matchesType && matchesSearch;
    });

    return [...filtered].sort((left, right) => {
      if (sortBy === "Latest downloaded") {
        return (
          new Date(right.downloadedAtIso).getTime() -
          new Date(left.downloadedAtIso).getTime()
        );
      }

      if (sortBy === "Oldest downloaded") {
        return (
          new Date(left.downloadedAtIso).getTime() -
          new Date(right.downloadedAtIso).getTime()
        );
      }

      if (sortBy === "Largest file") {
        return getSizeValue(right.size) - getSizeValue(left.size);
      }

      return getSizeValue(left.size) - getSizeValue(right.size);
    });
  }, [fileTypeFilter, search, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredResources.length / STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE),
  );

  const paginatedResources = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE;

    return filteredResources.slice(
      start,
      start + STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE,
    );
  }, [currentPage, filteredResources, totalPages]);

  const activeFilterCount =
    (fileTypeFilter === "All File Types" ? 0 : 1) + (search.trim() ? 1 : 0);

  const cycleSort = () => {
    const currentIndex = sortOptions.indexOf(sortBy);
    const nextIndex = (currentIndex + 1) % sortOptions.length;
    setSortBy(sortOptions[nextIndex]);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFileTypeFilter("All File Types");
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
              aria-label="Share downloads"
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
              Download History
            </h1>

            <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
              Your saved study files, kept in the same clean resource flow as the
              rest of the student app.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(studentDownloadedResources.length)}
                label="downloads"
              />
              <StudentCourseStatChip
                value={`${totalStorage.toFixed(1)} MB`}
                label="storage"
              />
              <StudentCourseStatChip
                value={String(verifiedCount)}
                label="verified"
              />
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
                Browse more resources
              </p>
            </div>

            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <Download className="h-4 w-4" strokeWidth={2} />
            </span>
          </Link>

          <div className="flex flex-wrap gap-2">
            {fileTypeOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setFileTypeFilter(option);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition ${
                  fileTypeFilter === option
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
            {fileTypeFilter !== "All File Types" ? (
              <button
                type="button"
                onClick={() => {
                  setFileTypeFilter("All File Types");
                  setCurrentPage(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-accent)] transition"
              >
                {fileTypeFilter}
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
              placeholder="Search downloads"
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
            {filteredResources.length} downloaded resources found
          </p>

          <button
            type="button"
            onClick={cycleSort}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]"
          >
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            {sortBy}
          </button>
        </div>

        {paginatedResources.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedResources.map((resource) => (
              <StudentProfileDownloadCard key={resource.id} resource={resource} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No matching downloads
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Try another file type or search keyword.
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
