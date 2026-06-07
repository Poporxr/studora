"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Search,
  X,
} from "lucide-react";

import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentAccountMenuTrigger } from "./student-account-drawer";
import { StudentProfileDownloadCard } from "./student-profile-download-card";
import { StudentNotificationsTrigger } from "./student-notifications";
import { usePaginatedItems } from "./use-paginated-items";
import {
  STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE,
  type StudentDownloadedResource,
} from "./student-profile-downloads-data";

type SortOption =
  | "Latest"
  | "Oldest"
  | "Largest file"
  | "Smallest file";

const sortOptions: SortOption[] = [
  "Latest",
  "Oldest",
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

export function StudentProfileDownloadsClient({
  initialResources,
}: {
  initialResources: StudentDownloadedResource[];
}) {
  const [fileTypeFilter, setFileTypeFilter] = useState("All File Types");
  const [sortBy, setSortBy] = useState<SortOption>("Latest");
  const [search, setSearch] = useState("");

  const fileTypeOptions = [
    "All File Types",
    ...Array.from(new Set(initialResources.map((resource) => resource.type))),
  ];

  const totalStorage = initialResources.reduce(
    (sum, resource) => sum + getSizeValue(resource.size),
    0,
  );

  const verifiedCount = initialResources.filter(
    (resource) => resource.verified,
  ).length;

  const filteredResources = useMemo(() => {
    const filtered = initialResources.filter((resource) => {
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
      if (sortBy === "Latest") {
        return (
          new Date(right.downloadedAtIso).getTime() -
          new Date(left.downloadedAtIso).getTime()
        );
      }

      if (sortBy === "Oldest") {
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
  }, [fileTypeFilter, initialResources, search, sortBy]);

  const {
    paginatedItems: paginatedResources,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(filteredResources, STUDENT_PROFILE_DOWNLOADS_PAGE_SIZE);

  const activeFilterCount =
    (fileTypeFilter === "All File Types" ? 0 : 1) + (search.trim() ? 1 : 0);

  const cycleSort = () => {
    const currentIndex = sortOptions.indexOf(sortBy);
    const nextIndex = (currentIndex + 1) % sortOptions.length;
    setSortBy(sortOptions[nextIndex]);
    resetPage();
  };

  const clearFilters = () => {
    setFileTypeFilter("All File Types");
    setSearch("");
    resetPage();
  };

  return (
    <div className="space-y-5 bg-[var(--student-app-bg)] pb-8 pt-0 md:-mt-1">
      <section className="space-y-4">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <h1 className="min-w-0 truncate text-[30px] font-black leading-none tracking-tight text-[var(--student-text)] sm:text-[34px]">
            Downloads
          </h1>

          <div className="flex shrink-0 items-center gap-2.5 md:hidden">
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
              Your saved study files, kept in the same clean resource flow as the
              rest of the student app.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(initialResources.length)}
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
              placeholder="Search downloads"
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
                aria-label="Clear downloads search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>

          <div className="flex flex-wrap gap-2">
            {fileTypeOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setFileTypeFilter(option);
                  resetPage();
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition ${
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
                  resetPage();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-accent)] transition"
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
            {filteredResources.length} downloaded resources found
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

        {paginatedResources.length > 0 ? (
          <div className="space-y-2.5">
            {paginatedResources.map((resource) => (
              <StudentProfileDownloadCard key={resource.id} resource={resource} />
            ))}
          </div>
        ) : (
          <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              No matching downloads
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Try another file type or search keyword.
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
