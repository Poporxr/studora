"use client";

import { ArrowUpDown, Funnel } from "lucide-react";
import { useState } from "react";

import type { StudentCourseDetail } from "./student-course-data";
import { StudentCourseBookmarkCard } from "./student-course-bookmark-card";
import { StudentCourseFilterChip } from "./student-course-filter-chip";
import { StudentCourseResourceCard } from "./student-course-resource-card";
import { StudentCourseShell } from "./student-course-shell";

export function StudentCourseDetailPage({
  course,
  courseCode,
}: {
  course: StudentCourseDetail;
  courseCode: string;
}) {
  const [activeTab, setActiveTab] = useState<"resources" | "bookmarks">(
    "resources",
  );

  return (
    <StudentCourseShell
      course={course}
      courseCode={courseCode}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "resources" ? (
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
            <p className="text-[12px] text-[var(--student-text-muted)]">
              {course.notesFound}
            </p>

            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]"
            >
              <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
              Latest
            </button>
          </div>

          <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-4 lg:space-y-0">
            {course.resources.length > 0 ? (
              course.resources.map((resource) => (
                <StudentCourseResourceCard
                  key={resource.id}
                  resource={resource}
                />
              ))
            ) : (
              <div className="rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center lg:col-span-2">
                <h3 className="text-[15px] font-medium text-[var(--student-text)]">
                  No resources yet
                </h3>
                <p className="mt-1 text-[12px] leading-6 text-[var(--student-text-muted)]">
                  Approved materials for this course will appear here.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-5">
            <div className="min-w-0">
              <h2 className="text-[16px] font-medium text-[var(--student-text)]">
                Unlock all {course.code} resources
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--student-text-muted)]">
                Access premium study materials, past exams, and tutor-verified
                notes.
              </p>
            </div>

            <button
              type="button"
              className="inline-flex shrink-0 rounded-[10px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-indigo-700"
            >
              Go Pro
            </button>
          </div>

          <div className="hidden rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)] md:block">
            <h2 className="text-[16px] font-medium text-[var(--student-text)]">
              Course overview
            </h2>
            <p className="mt-2 text-[13px] leading-7 text-[var(--student-text-muted)]">
              {course.code} focuses on core concepts, revision materials, and
              downloadable notes. Use the resource hub card above when you want
              the full library, while this screen keeps the most relevant study
              materials front and center.
            </p>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
              Saved for later
            </p>
            <h2 className="mt-2 text-[18px] font-medium text-[var(--student-text)]">
              Your bookmarked {course.code} content
            </h2>
            <p className="mt-2 text-[13px] leading-7 text-[var(--student-text-muted)]">
              Keep revision snippets, tricky questions, and AI summaries in one
              place so you can return to them before class or exams.
            </p>
          </div>

          {course.bookmarks.length > 0 ? (
            <div className="space-y-3">
              {course.bookmarks.map((bookmark) => (
                <StudentCourseBookmarkCard
                  key={bookmark.id}
                  bookmark={bookmark}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)]">
              <h3 className="text-[15px] font-medium text-[var(--student-text)]">
                No bookmarks yet
              </h3>
              <p className="mt-1 text-[12px] leading-6 text-[var(--student-text-muted)]">
                Save useful {course.code} resources and they will appear here.
              </p>
            </div>
          )}
        </section>
      )}
    </StudentCourseShell>
  );
}
