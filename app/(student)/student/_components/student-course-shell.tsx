import { Files, FolderOpen, Share2 } from "lucide-react";

import type { ReactNode } from "react";

import type { StudentCourseDetail } from "./student-course-data";
import { StudentBackButton } from "./student-back-button";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentCourseTabButton } from "./student-course-tab";

export function StudentCourseShell({
  course,
  courseCode,
  activeTab,
  onTabChange,
  children,
}: {
  course: StudentCourseDetail;
  courseCode: string;
  activeTab: "resources" | "all-resources";
  onTabChange: (tab: "resources" | "all-resources") => void;
  children: ReactNode;
}) {
  void courseCode;

  return (
    <div className="space-y-6 pb-8">
      <section className="space-y-5 pt-1">
        <div className="flex items-center justify-between">
          <StudentBackButton
            label="Go back"
            fallbackHref="/student/courses"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] ring-1 ring-black/5 transition hover:bg-[var(--student-surface-alt)] dark:ring-white/8"
          />

          <button
            type="button"
            aria-label="Share course"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] ring-1 ring-black/5 transition hover:bg-[var(--student-surface-alt)] dark:ring-white/8"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="rounded-[26px] bg-[linear-gradient(180deg,var(--student-surface)_0%,var(--student-surface-alt)_100%)] px-5 py-5 shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center rounded-full bg-[var(--student-surface)] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)] ring-1 ring-black/5 dark:ring-white/8">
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

            <div className="mt-4 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(course.resources.length)}
                label="resources"
              />
              <StudentCourseStatChip
                value={course.semester ?? "N/A"}
                label="semester"
              />
            </div>
          </div>

        </div>

        <div className="flex min-w-0 flex-nowrap gap-2 overflow-x-auto rounded-full bg-[var(--student-surface)] p-1 shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8">
          <div className="shrink-0">
            <StudentCourseTabButton
              label="Top Resources"
              active={activeTab === "resources"}
              onClick={() => onTabChange("resources")}
              icon={<FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />}
            />
          </div>
          <div className="shrink-0">
            <StudentCourseTabButton
              label="All resources"
              active={activeTab === "all-resources"}
              onClick={() => onTabChange("all-resources")}
              icon={<Files className="h-3.5 w-3.5" strokeWidth={2} />}
            />
          </div>
        </div>
      </section>

      {children}
    </div>
  );
}
