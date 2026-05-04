import Link from "next/link";
import { ArrowLeft, ArrowRight, Bookmark, FolderOpen, Share2 } from "lucide-react";

import type { ReactNode } from "react";

import type { StudentCourseDetail } from "./student-course-data";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentCourseTabButton } from "./student-course-tab";

export function StudentCourseShell({
  course,
  courseCode,
  activeTab,
  onTabChange,
  showResourceCta = true,
  children,
}: {
  course: StudentCourseDetail;
  courseCode: string;
  activeTab: "resources" | "bookmarks";
  onTabChange: (tab: "resources" | "bookmarks") => void;
  showResourceCta?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6 pb-8">
      <section className="space-y-6 pt-1">
        <div className="flex items-center justify-between">
          <Link
            href="/student/courses"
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

        <div className="space-y-4">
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
              <StudentCourseStatChip
                value={String(course.resources.length)}
                label="resources"
              />
              <StudentCourseStatChip
                value={String(course.bookmarks.length)}
                label="bookmarks"
              />
              <StudentCourseStatChip
                value={course.semester ?? "N/A"}
                label="semester"
              />
            </div>
          </div>

          {showResourceCta ? (
            <Link
              href={`/student/courses/${courseCode}/resources`}
              className="flex items-center justify-between gap-4 rounded-[22px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-4 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
            >
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
                  <FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />
                  Resource Hub
                </p>
                <p className="mt-1 text-[15px] font-medium text-[var(--student-text)]">
                  Open all {course.code} materials
                </p>
                <p className="mt-1 text-[12px] leading-6 text-[var(--student-text-muted)]">
                  Browse slides, notes, revision packs, and past questions in one
                  place.
                </p>
              </div>

              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </span>
            </Link>
          ) : null}
        </div>

        <div className="flex gap-0 border-b border-[var(--student-border)]">
          <div className="px-4 first:pl-0">
            <StudentCourseTabButton
              label="Top Resources"
              active={activeTab === "resources"}
              onClick={() => onTabChange("resources")}
            />
          </div>
          <div className="px-4 first:pl-0">
            <StudentCourseTabButton
              label="Bookmarks"
              active={activeTab === "bookmarks"}
              onClick={() => onTabChange("bookmarks")}
              icon={<Bookmark className="h-3.5 w-3.5" strokeWidth={2} />}
            />
          </div>
        </div>
      </section>

      {children}
    </div>
  );
}
