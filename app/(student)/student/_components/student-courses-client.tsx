"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Search, SlidersHorizontal, X } from "lucide-react";

import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentMobileCourseCard } from "./student-mobile-course-card";
import { StudentAccountMenuTrigger } from "./student-account-drawer";
import { StudentNotificationsTrigger } from "./student-notifications";
import type { StudentCourseSummary } from "./student-course-data";
import { usePaginatedItems } from "./use-paginated-items";

const COURSES_PAGE_SIZE = 8;
const ALL_SEMESTERS = "all";

function normalizeLevel(level: string) {
  return level.replace(/\s+/g, " ").trim();
}

function normalizeSemester(value: string | null | undefined) {
  return value && /^\d+$/.test(value) ? value : ALL_SEMESTERS;
}

type StudentCourseLevelFilter = {
  code: string;
  label: string;
  count: number;
};

type SemesterFilter = {
  value: string;
  label: string;
  count: number;
};

export function StudentCoursesClient({
  courses,
  levels,
  selectedLevelCode,
  selectedLevelLabel,
  selectedSemester,
}: {
  courses: StudentCourseSummary[];
  levels: StudentCourseLevelFilter[];
  selectedLevelCode: string;
  selectedLevelLabel: string;
  selectedSemester?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const filterMenuRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const activeSemester = normalizeSemester(selectedSemester);

  const semesterFilters = useMemo<SemesterFilter[]>(() => {
    const counts = new Map<number, number>();

    for (const course of courses) {
      if (typeof course.semesterValue !== "number") {
        continue;
      }

      counts.set(course.semesterValue, (counts.get(course.semesterValue) ?? 0) + 1);
    }

    return Array.from(counts.entries())
      .sort(([first], [second]) => first - second)
      .map(([semester, count]) => ({
        value: String(semester),
        label: `${semester}${semester === 1 ? "st" : semester === 2 ? "nd" : semester === 3 ? "rd" : "th"} Semester`,
        count,
      }));
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesSearch =
        !query ||
        course.code.toLowerCase().includes(query) ||
        course.title.toLowerCase().includes(query) ||
        course.level.toLowerCase().includes(query) ||
        course.department?.toLowerCase().includes(query);
      const matchesSemester =
        activeSemester === ALL_SEMESTERS ||
        String(course.semesterValue) === activeSemester;

      return matchesSearch && matchesSemester;
    });
  }, [activeSemester, courses, search]);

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

  function clearSearch() {
    setSearch("");
    resetPage();
  }

  function selectLevel(levelCode: string) {
    const params = new URLSearchParams();
    params.set("level", levelCode);
    setSearch("");
    setShowFilters(false);
    resetPage();
    router.push(`${pathname}?${params.toString()}`);
  }

  function selectSemester(semester: string) {
    const params = new URLSearchParams();

    if (selectedLevelCode) {
      params.set("level", selectedLevelCode);
    }

    if (semester !== ALL_SEMESTERS) {
      params.set("semester", semester);
    }

    setShowFilters(false);
    resetPage();
    router.push(params.size > 0 ? `${pathname}?${params.toString()}` : pathname);
  }

  useEffect(() => {
    if (!showFilters) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        filterMenuRef.current &&
        !filterMenuRef.current.contains(event.target as Node)
      ) {
        setShowFilters(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowFilters(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showFilters]);

  return (
    <div className="space-y-6 pb-8 pt-0 md:-mt-1">
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="min-w-0 text-[30px] font-semibold leading-none tracking-tight text-[var(--student-text)] sm:text-[34px]">
            Courses
          </h1>

          <div className="flex items-center gap-2.5 md:hidden">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
              iconClassName="h-[22px] w-[22px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-[var(--student-accent-soft)]0"
              srLabel="Open notifications"
            />

            <StudentAccountMenuTrigger
              className="inline-flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
              imageClassName="h-9 w-9 rounded-full object-cover"
              fallbackClassName="h-9 w-9 rounded-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-[18px] border border-[var(--student-border)] bg-white px-4 py-3 shadow-[var(--student-shadow)] transition focus-within:border-[var(--student-accent-border)] focus-within:bg-white dark:bg-[var(--student-surface)] dark:focus-within:bg-[var(--student-surface)]">
            <Search
              className="h-5 w-5 shrink-0 text-slate-400 dark:text-[var(--student-text-muted)]"
              strokeWidth={2}
            />
            <input
              id="student-course-search"
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Search courses..."
              className="min-w-0 flex-1 bg-transparent text-[15px] text-slate-950 outline-none placeholder:text-slate-400 dark:text-[var(--student-text)] dark:placeholder:text-[var(--student-text-soft)]"
            />
            {search ? (
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/5 text-[var(--student-text-muted)] dark:bg-white/8"
                aria-label="Clear course search"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}
          </label>

          <div className="relative shrink-0" ref={filterMenuRef}>
            <button
              type="button"
              aria-label="Filter courses"
              aria-expanded={showFilters}
              aria-haspopup="menu"
              aria-controls="course-filter-menu"
              onClick={() => setShowFilters((value) => !value)}
              className={[
                "inline-flex h-12 w-12 items-center justify-center rounded-full border transition",
                showFilters
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-transparent bg-[var(--student-surface)] text-[var(--student-text)] shadow-[var(--student-shadow)] ring-1 ring-black/5 hover:text-[var(--student-accent)] dark:ring-white/8",
              ].join(" ")}
            >
              <SlidersHorizontal className="h-5 w-5" strokeWidth={2} />
            </button>

            {showFilters ? (
              <div
                id="course-filter-menu"
                role="menu"
                className="absolute right-0 top-14 z-30 w-[min(18rem,calc(100vw-2rem))] rounded-[18px] bg-[var(--student-surface)] p-3 shadow-[0_20px_50px_rgba(15,23,42,0.18)] ring-1 ring-black/5 dark:ring-white/8"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)]">
                    Level
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {levels.map((level) => (
                      <FilterOption
                        key={level.code}
                        label={normalizeLevel(level.label)}
                        active={selectedLevelCode === level.code}
                        onClick={() => selectLevel(level.code)}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-text-muted)]">
                    Semester
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <FilterOption
                      label="All"
                      active={activeSemester === ALL_SEMESTERS}
                      onClick={() => selectSemester(ALL_SEMESTERS)}
                    />
                    {semesterFilters.map((semester) => (
                      <FilterOption
                        key={semester.value}
                        label={semester.label}
                        active={activeSemester === semester.value}
                        onClick={() => selectSemester(semester.value)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

<section className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4">
  {paginatedCourses.length > 0 ? (
    paginatedCourses.map((course) => (
      <StudentMobileCourseCard key={course.href} course={course} />
    ))
  ) : (
    <div className="rounded-[22px] bg-[var(--student-surface)] px-4 py-12 text-center shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8">
      <p className="text-[15px] font-medium text-[var(--student-text)]">
        No matching courses
      </p>
      <p className="mt-1 text-[13px] text-[var(--student-text-muted)]">
        {courses.length === 0
          ? `No ${normalizeLevel(selectedLevelLabel)} courses are available yet.`
          : "Try another keyword or switch to a different filter."}
      </p>
    </div>
  )}
</section>

      <StudentCourseResourcesPagination
        currentPage={safePage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}

function FilterOption({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition",
        active
          ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
          : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]",
      ].join(" ")}
    >
      {active ? <Check className="h-3 w-3" strokeWidth={2.4} /> : null}
      {label}
    </button>
  );
}
