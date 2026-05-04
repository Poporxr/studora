"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Search, SlidersHorizontal, X } from "lucide-react";

import { DefaultImage } from "./default-image";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentCourseResourcesFilterChip } from "./student-course-resources-filter-chip";
import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentMobileCourseCard } from "./student-mobile-course-card";
import { StudentNotificationsTrigger } from "./student-notifications";
import type { StudentCourseSummary } from "./student-course-data";
import { usePaginatedItems } from "./use-paginated-items";

const COURSES_PAGE_SIZE = 4;
const ALL_LEVELS = "All levels";

function normalizeLevel(level: string) {
  return level.replace(/\s+/g, " ").trim();
}

export function StudentCoursesClient({
  courses,
  defaultLevel,
  studentInitials,
}: {
  courses: StudentCourseSummary[];
  defaultLevel: string;
  studentInitials: string;
}) {
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [activeLevel, setActiveLevel] = useState(() => {
    const normalizedDefaultLevel = normalizeLevel(defaultLevel);
    const hasDefaultLevel = courses.some(
      (course) => normalizeLevel(course.level) === normalizedDefaultLevel,
    );

    return hasDefaultLevel ? normalizedDefaultLevel : ALL_LEVELS;
  });

  const levels = useMemo(() => {
    return [
      ALL_LEVELS,
      ...Array.from(new Set(courses.map((course) => normalizeLevel(course.level)))),
    ];
  }, [courses]);

  const levelCounts = useMemo(() => {
    return levels.reduce<Record<string, number>>((accumulator, level) => {
      accumulator[level] =
        level === ALL_LEVELS
          ? courses.length
          : courses.filter((course) => normalizeLevel(course.level) === level)
              .length;
      return accumulator;
    }, {});
  }, [courses, levels]);

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesLevel =
        activeLevel === ALL_LEVELS || normalizeLevel(course.level) === activeLevel;
      const matchesSearch =
        !query ||
        course.code.toLowerCase().includes(query) ||
        course.title.toLowerCase().includes(query) ||
        course.level.toLowerCase().includes(query);

      return matchesLevel && matchesSearch;
    });
  }, [activeLevel, courses, search]);

  const sortedCourses = useMemo(() => {
    return [...filteredCourses].sort((first, second) =>
      first.code.localeCompare(second.code),
    );
  }, [filteredCourses]);

  const {
    paginatedItems: paginatedCourses,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(sortedCourses, COURSES_PAGE_SIZE);

  const totalResources = useMemo(
    () => courses.reduce((total, course) => total + course.resources, 0),
    [courses],
  );

  const averageProgress = useMemo(() => {
    if (courses.length === 0) {
      return 0;
    }

    return Math.round(
      courses.reduce((total, course) => total + course.progress, 0) /
        courses.length,
    );
  }, [courses]);

  function clearSearch() {
    setSearch("");
    resetPage();
  }

  function clearFilters() {
    setActiveLevel(ALL_LEVELS);
    setSearch("");
    resetPage();
  }

  return (
    <div className="space-y-5 pb-6 pt-0 md:-mt-2 lg:-mt-3">
      <div className="flex items-center justify-between gap-3 md:hidden">
        <DefaultImage
          alt="Student profile image"
          variant="avatar"
          initials={studentInitials}
          tone="violet"
          className="h-10 w-10 shrink-0 rounded-full border border-[var(--student-border)] sm:hidden"
        />

        <div className="ml-auto flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Toggle course search"
            onClick={() => setShowSearch((value) => !value)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>

          <StudentNotificationsTrigger
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)] md:hidden"
            iconClassName="h-[18px] w-[18px]"
            dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-indigo-500"
            srLabel="Open notifications"
          />
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="min-w-0 text-[32px] font-semibold leading-none tracking-tight text-[var(--student-text)] sm:text-[36px]">
            Courses
          </h1>

          <button
            type="button"
            aria-label="Toggle course search"
            onClick={() => setShowSearch((value) => !value)}
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)] md:inline-flex"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        </div>

        <div className="min-w-0">
          <p className="max-w-[38rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
            Track department courses, open course resources, and continue from
            the subjects that matter this semester.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <StudentCourseStatChip value={String(courses.length)} label="courses" />
          <StudentCourseStatChip
            value={String(totalResources)}
            label="resources"
          />
          <StudentCourseStatChip
            value={`${averageProgress}%`}
            label="average"
          />
        </div>
      </section>

      {showSearch ? (
        <label className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] transition focus-within:border-[var(--student-accent-border)]">
          <Search
            className="h-4 w-4 text-[var(--student-text-muted)]"
            strokeWidth={2}
          />
          <input
            autoFocus
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search courses"
            className="w-full bg-transparent text-[14px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)]"
          />
          {search ? (
            <button
              type="button"
              onClick={clearSearch}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/5 text-[var(--student-text-muted)]"
              aria-label="Clear course search"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          ) : null}
        </label>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-2 text-[12px] font-medium text-[var(--student-text-muted)]">
              <SlidersHorizontal className="h-[13px] w-[13px]" strokeWidth={2} />
              Level
            </span>

            {levels.map((level) => (
              <StudentCourseResourcesFilterChip
                key={level}
                label={level}
                count={levelCounts[level]}
                active={activeLevel === level}
                onClick={() => {
                  setActiveLevel(level);
                  resetPage();
                }}
              />
            ))}
          </div>

          {(activeLevel !== ALL_LEVELS || search) ? (
            <button
              type="button"
              onClick={clearFilters}
              className="hidden text-[12px] font-medium text-[var(--student-accent)] md:inline-flex"
            >
              Clear all
            </button>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">
            {sortedCourses.length} courses found
          </p>

          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]">
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Code A-Z
          </span>
        </div>

        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-4 lg:space-y-0">
          {paginatedCourses.length > 0 ? (
            paginatedCourses.map((course) => (
              <StudentMobileCourseCard key={course.href} course={course} />
            ))
          ) : (
            <div className="rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center lg:col-span-2">
              <h3 className="text-[15px] font-medium text-[var(--student-text)]">
                No matching courses
              </h3>
              <p className="mt-1 text-[12px] leading-6 text-[var(--student-text-muted)]">
                {courses.length === 0
                  ? "Your enrolled courses will appear here once onboarding or enrollment data is available."
                  : "Try another keyword or switch to a different level filter."}
              </p>
            </div>
          )}
        </div>

        <StudentCourseResourcesPagination
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </section>
    </div>
  );
}
