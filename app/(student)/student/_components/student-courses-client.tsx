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
      if (typeof course.semesterValue !== "number") continue;
      counts.set(course.semesterValue, (counts.get(course.semesterValue) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a - b)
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

  const sortedCourses = useMemo(
    () => [...filteredCourses].sort((a, b) => a.code.localeCompare(b.code)),
    [filteredCourses],
  );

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
    if (selectedLevelCode) params.set("level", selectedLevelCode);
    if (semester !== ALL_SEMESTERS) params.set("semester", semester);
    setShowFilters(false);
    resetPage();
    router.push(params.size > 0 ? `${pathname}?${params.toString()}` : pathname);
  }

  useEffect(() => {
    if (!showFilters) return;

    function handlePointerDown(event: PointerEvent) {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setShowFilters(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setShowFilters(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showFilters]);

  return (
    <div className="space-y-5 pb-8 pt-0 md:-mt-1">
      <section className="space-y-4">
        {/* Page header */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="min-w-0 text-[26px] font-semibold tracking-tight text-slate-950 dark:text-white sm:text-[30px]">
            Courses
          </h1>

          <div className="flex items-center gap-2 md:hidden">
            <StudentNotificationsTrigger
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-white/50 dark:hover:bg-white/[0.06] dark:hover:text-white"
              iconClassName="h-5 w-5"
              dotClassName="absolute right-[9px] top-[9px] h-1.5 w-1.5 rounded-full bg-violet-400"
              srLabel="Open notifications"
            />
            <StudentAccountMenuTrigger
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-slate-200/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-300 dark:hover:bg-white/[0.06] dark:focus-visible:ring-white/20"
              imageClassName="h-8 w-8 rounded-full object-cover"
              fallbackClassName="h-8 w-8 rounded-full"
            />
          </div>
        </div>

        {/* Search + filter row */}
        <div className="flex items-center gap-2.5">
          <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-[11px] shadow-sm transition focus-within:border-slate-300 focus-within:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:shadow-none dark:focus-within:border-white/[0.16] dark:focus-within:bg-white/[0.06]">
            <Search className="h-[17px] w-[17px] shrink-0 text-slate-400 dark:text-white/30" strokeWidth={2} />
            <input
              id="student-course-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder="Search courses..."
              className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-white/25"
            />
            {search ? (
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:bg-white/[0.08] dark:text-white/40 dark:hover:bg-white/[0.14] dark:hover:text-white/70"
                aria-label="Clear course search"
              >
                <X className="h-3 w-3" strokeWidth={2} />
              </button>
            ) : null}
          </label>

          {/* Filter toggle */}
          <div className="relative shrink-0" ref={filterMenuRef}>
            <button
              type="button"
              aria-label="Filter courses"
              aria-expanded={showFilters}
              aria-haspopup="menu"
              aria-controls="course-filter-menu"
              onClick={() => setShowFilters((v) => !v)}
              className={[
                "inline-flex h-[46px] w-[46px] items-center justify-center rounded-xl transition",
                showFilters
                  ? "bg-slate-950 text-white dark:bg-white dark:text-[#0d0d0f]"
                  : "border border-slate-200/80 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/50 dark:hover:border-white/[0.14] dark:hover:bg-white/[0.08] dark:hover:text-white",
              ].join(" ")}
            >
              <SlidersHorizontal className="h-[17px] w-[17px]" strokeWidth={2} />
            </button>

            {showFilters ? (
              <div
                id="course-filter-menu"
                role="menu"
                className="absolute right-0 top-[52px] z-30 w-[min(17rem,calc(100vw-2rem))] rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_24px_64px_rgba(15,23,42,0.14)] dark:border-white/[0.08] dark:bg-[#141416] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
              >
                <div className="space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-white/25">
                    Level
                  </p>
                  <div className="flex flex-wrap gap-1.5">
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

                <div className="mt-4 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-white/25">
                    Semester
                  </p>
                  <div className="flex flex-wrap gap-1.5">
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

      {/* Course grid */}
      <section className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2.5 lg:space-y-0">
        {paginatedCourses.length > 0 ? (
          paginatedCourses.map((course) => (
            <StudentMobileCourseCard key={course.href} course={course} />
          ))
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm dark:border-white/[0.06] dark:bg-transparent dark:shadow-none">
            <p className="text-sm font-medium text-slate-600 dark:text-white/60">No matching courses</p>
            <p className="mt-1.5 text-[13px] text-slate-400 dark:text-white/25">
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
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium transition",
        active
          ? "bg-slate-950 text-white dark:bg-white dark:text-[#0d0d0f]"
          : "border border-slate-200/80 bg-slate-50 text-slate-500 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/40 dark:hover:border-white/[0.15] dark:hover:bg-white/[0.08] dark:hover:text-white/75",
      ].join(" ")}
    >
      {active ? <Check className="h-[11px] w-[11px]" strokeWidth={2.5} /> : null}
      {label}
    </button>
  );
}
