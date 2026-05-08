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
      <section className="space-y-6 pt-1">
        <div className="flex items-center justify-between">
          <StudentBackButton
            label="Go back"
            fallbackHref="/student/courses"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          />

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
                value={course.semester ?? "N/A"}
                label="semester"
              />
            </div>
          </div>

        </div>

        <div className="flex min-w-0 flex-nowrap gap-8 overflow-x-auto border-b border-[var(--student-border)]">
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
