"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpDown, Funnel, Search, X } from "lucide-react";

import {
  COURSE_RESOURCE_FILTERS,
  COURSE_RESOURCES,
  COURSE_RESOURCES_PAGE_SIZE,
  type StudentCourseLibraryResource,
  type StudentCourseResourceType,
} from "./student-course-resources-data";
import { StudentCourseResourcesCard } from "./student-course-resources-card";
import { StudentCourseResourcesFilterChip } from "./student-course-resources-filter-chip";
import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";

export function StudentCourseResourcesClient({
  courseCode,
  courseTitle,
}: {
  courseCode: string;
  courseTitle: string;
}) {
  const [activeType, setActiveType] = useState<StudentCourseResourceType | "All">(
    "All",
  );
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortLabel] = useState("Latest");

  const filterCounts = useMemo(() => {
    return COURSE_RESOURCE_FILTERS.reduce<Record<string, number>>(
      (accumulator, filter) => {
        accumulator[filter.value] =
          filter.value === "All"
            ? COURSE_RESOURCES.length
            : COURSE_RESOURCES.filter(
                (resource) => resource.type === filter.value,
              ).length;
        return accumulator;
      },
      {},
    );
  }, []);

  const activeFilters = useMemo(() => {
    const values: string[] = [];
    if (activeType !== "All") {
      values.push(activeType);
    }
    if (search.trim()) {
      values.push(`Search: ${search.trim()}`);
    }
    return values;
  }, [activeType, search]);

  const filteredResources = useMemo(() => {
    return COURSE_RESOURCES.filter((resource) => {
      const matchesType = activeType === "All" || resource.type === activeType;
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        resource.title.toLowerCase().includes(query) ||
        resource.author.toLowerCase().includes(query) ||
        resource.type.toLowerCase().includes(query);

      return matchesType && matchesSearch;
    });
  }, [activeType, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredResources.length / COURSE_RESOURCES_PAGE_SIZE),
  );

  const paginatedResources = useMemo(() => {
    const start = (currentPage - 1) * COURSE_RESOURCES_PAGE_SIZE;
    return filteredResources.slice(start, start + COURSE_RESOURCES_PAGE_SIZE);
  }, [currentPage, filteredResources]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeType, search]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  function clearAll() {
    setActiveType("All");
    setSearch("");
  }

  function removeFilter(filter: string) {
    if (filter === activeType) {
      setActiveType("All");
    }
    if (filter.startsWith("Search:")) {
      setSearch("");
    }
  }

  return (
    <div className="space-y-4 pb-6 pt-1">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/student/courses"
          aria-label="Back"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
        </Link>

        <button
          type="button"
          aria-label="Toggle search"
          onClick={() => setShowSearch((value) => !value)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
        >
          <Search className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>
      </div>

      <section className="space-y-1">
        <h1 className="text-[24px] font-medium tracking-tight text-[var(--student-text)]">
          All resources
        </h1>
        <p className="text-[13px] leading-6 text-[var(--student-text-muted)]">
          Browse lecturer notes, student notes, PDFs, and past questions for{" "}
          {courseCode} {courseTitle}.
        </p>
      </section>

      {showSearch ? (
        <label className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] focus-within:border-[var(--student-accent-border)]">
          <Search
            className="h-4 w-4 text-[var(--student-text-muted)]"
            strokeWidth={2}
          />
          <input
            autoFocus
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search resources"
            className="w-full bg-transparent text-[14px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)]"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/5 text-[var(--student-text-muted)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          ) : null}
        </label>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-2 text-[12px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
            >
              <Funnel className="h-[13px] w-[13px]" strokeWidth={2} />
              Filter
            </button>

            {COURSE_RESOURCE_FILTERS.map((filter) => (
              <StudentCourseResourcesFilterChip
                key={filter.value}
                label={filter.label}
                count={filterCounts[filter.value]}
                active={activeType === filter.value}
                onClick={() => setActiveType(filter.value)}
              />
            ))}

            {activeFilters
              .filter((item) => item.startsWith("Search:"))
              .map((item) => (
                <StudentCourseResourcesFilterChip
                  key={item}
                  label={item}
                  active
                  withClose
                  onRemove={() => removeFilter(item)}
                />
              ))}
          </div>

          <button
            type="button"
            onClick={clearAll}
            className="hidden text-[12px] font-medium text-[var(--student-accent)] md:inline-flex"
          >
            Clear all
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {filteredResources.length} resources found
          </p>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]"
          >
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            {sortLabel}
          </button>
        </div>

        <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-4 lg:space-y-0">
          {paginatedResources.length > 0 ? (
            paginatedResources.map((resource: StudentCourseLibraryResource) => (
              <StudentCourseResourcesCard key={resource.id} resource={resource} />
            ))
          ) : (
            <div className="rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center lg:col-span-2">
              <h3 className="text-[15px] font-medium text-[var(--student-text)]">
                No matching resources
              </h3>
              <p className="mt-1 text-[12px] leading-6 text-[var(--student-text-muted)]">
                Try another keyword or remove some filters.
              </p>
            </div>
          )}
        </div>

        <StudentCourseResourcesPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />

        <div className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-5">
          <div className="min-w-0">
            <h2 className="text-[16px] font-medium text-[var(--student-text)]">
              Unlock the full resource library
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--student-text-muted)]">
              Access premium study materials, tutor-verified notes, and full past
              exam packs.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex shrink-0 rounded-[10px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:opacity-90"
          >
            Go Pro
          </button>
        </div>

        <div className="hidden rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)] md:block">
          <h2 className="text-[16px] font-medium text-[var(--student-text)]">
            Resource overview
          </h2>
          <p className="mt-2 text-[13px] leading-7 text-[var(--student-text-muted)]">
            This screen keeps the full {courseCode} material library in one place
            while preserving the same calm, focused course-page feel. Use filters
            above to narrow by resource type and search when you need a specific
            file quickly.
          </p>
        </div>
      </section>
    </div>
  );
}
