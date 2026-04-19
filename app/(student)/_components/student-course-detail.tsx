import Link from "next/link";
import { ArrowLeft, ArrowUpDown, Funnel, Share2 } from "lucide-react";

import type { StudentCourseDetail } from "./student-course-data";
import { StudentCourseFilterChip } from "./student-course-filter-chip";
import { StudentCourseResourceCard } from "./student-course-resource-card";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentCourseTab } from "./student-course-tab";

export function StudentCourseDetailPage({
  course,
  courseCode,
}: {
  course: StudentCourseDetail;
  courseCode: string;
}) {
  return (
    <div className="space-y-6 pb-8">
      <section className="space-y-6 pt-1">
        <div className="flex items-center justify-between">
          <Link
            href="/courses"
            aria-label="Back to courses"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>

          <button
            type="button"
            aria-label="Share course"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex items-start gap-5">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
              {course.level}
            </span>

            <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
              {course.code}
            </h1>

            <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--student-text-muted)]">
              {course.title}
            </p>

            <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--student-text-muted)]">
              {course.lecturer}
              <span className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--student-text-soft)]" />
              {course.students}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StudentCourseStatChip value="42" label="resources" />
              <StudentCourseStatChip value="8" label="weeks left" />
              <StudentCourseStatChip value="2nd" label="semester" />
            </div>
          </div>
        </div>

        <div className="flex gap-0 border-b border-[var(--student-border)]">
          {["Overview", "Resources", "Announcements"].map((tab) => (
            <div key={tab} className="px-4 first:pl-0">
              <StudentCourseTab label={tab} active={tab === "Resources"} />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
            >
              <Funnel className="h-[13px] w-[13px]" strokeWidth={2} />
              Filter
            </button>

            {course.filters.map((filter) => (
              <StudentCourseFilterChip
                key={filter}
                label={filter}
                active
                withClose
              />
            ))}
          </div>

          <button
            type="button"
            className="hidden text-[12px] font-medium text-[var(--student-accent)] md:inline-flex"
          >
            Clear all
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-[var(--student-text-muted)]">{course.notesFound}</p>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]"
          >
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Latest
          </button>
        </div>

        <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-4 lg:space-y-0">
          {course.resources.map((resource) => (
            <StudentCourseResourceCard key={resource.id} resource={resource} />
          ))}
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-5">
          <div className="min-w-0">
            <h2 className="text-[16px] font-medium text-[var(--student-text)]">
              Unlock all {course.code} resources
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--student-text-muted)]">
              Access premium study materials, past exams, and tutor-verified notes.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex shrink-0 rounded-[10px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-indigo-700"
          >
            Go Pro
          </button>
        </div>

        <div className="md:hidden">
          <button type="button" className="text-[12px] font-medium text-[var(--student-accent)]">
            Clear all
          </button>
        </div>

        <div className="hidden rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)] md:block">
          <h2 className="text-[16px] font-medium text-[var(--student-text)]">
            Course overview
          </h2>
          <p className="mt-2 text-[13px] leading-7 text-[var(--student-text-muted)]">
            {course.code} focuses on core concepts, revision materials, and downloadable notes.
            This page is wired from the course listing and opens its matching
            resource hub directly.
          </p>
          <div className="mt-4">
            <Link
              href={`/courses/${courseCode}/resources`}
              className="inline-flex rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3.5 py-2 text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-border)]"
            >
              Open nested resources route
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
