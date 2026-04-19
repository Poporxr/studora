import { Search, SlidersHorizontal } from "lucide-react";

import {
  allCourses,
  courseCategories as categories,
  myCourses,
} from "../_components/student-course-data";
import { DefaultImage } from "../_components/default-image";
import { StudentExploreCourseCard } from "../_components/student-explore-course-card";
import { StudentMobileCourseCard } from "../_components/student-mobile-course-card";
import { StudentNotificationsTrigger } from "../_components/student-notifications";
import { StudentSectionHeader } from "../_components/student-section-header";

export default function CoursesPage() {
  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      <section className="space-y-5 pt-1 md:hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[2.25rem] font-semibold leading-none tracking-tight text-[var(--student-text)]">
              Courses
            </h1>
            <p className="pt-2 text-[15px] leading-6 text-[var(--student-text-muted)]">
              Your academic journey starts here.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
              iconClassName="h-[18px] w-[18px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-indigo-500"
              srLabel="Open notifications"
            />

            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="D"
              tone="violet"
              className="h-11 w-11 shrink-0 rounded-full border border-[var(--student-border)]"
            />
          </div>
        </div>

        <label className="group flex items-center gap-3 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] transition focus-within:border-indigo-400">
          <Search className="h-[19px] w-[19px] text-[var(--student-text-soft)] transition group-focus-within:text-[var(--student-accent)]" />
          <input
            type="text"
            placeholder="Search courses..."
            className="w-full bg-transparent text-[15px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
          />
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border-l border-[var(--student-border)] pl-3 text-[var(--student-text-muted)]">
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </div>
        </label>
      </section>

      <section className="space-y-4">
        <StudentSectionHeader title="My Courses" href="/courses" />

        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-4 lg:space-y-0">
          {myCourses.map((course) => (
            <StudentMobileCourseCard key={course.href} course={course} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
          Explore All Courses
        </h2>

        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((category, index) => (
            <button
              key={category}
              type="button"
              className={`shrink-0 rounded-full border px-4 py-3 text-[13px] font-medium transition ${
                index === 0
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-4 lg:space-y-0">
          {allCourses.map((course) => (
            <StudentExploreCourseCard key={course.href} course={course} />
          ))}
        </div>
      </section>
    </div>
  );
}
