import { Files, FolderOpen, Share2, Users } from "lucide-react";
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
    <div className="space-y-5 pb-8">
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <StudentBackButton
            label="Go back"
            fallbackHref="/student/courses"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200/70 bg-white text-neutral-500 shadow-sm transition hover:bg-neutral-50 dark:border-white/10 dark:bg-white/6 dark:text-neutral-300 dark:hover:bg-white/10"
          />

          <button
            type="button"
            aria-label="Share course"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200/70 bg-white text-neutral-500 shadow-sm transition hover:bg-neutral-50 dark:border-white/10 dark:bg-white/6 dark:text-neutral-300 dark:hover:bg-white/10"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div className="relative overflow-hidden rounded-[26px] bg-white px-5 py-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)] dark:bg-[#1A1A19]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(circle, #00000008 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          <div className="relative min-w-0">
            <span className="inline-block rounded-md border border-neutral-100 bg-neutral-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400 dark:border-white/8 dark:bg-white/4 dark:text-neutral-500">
              {course.level}
            </span>

            <h1 className="mt-2 font-mono text-[38px] font-black leading-none tracking-tight text-neutral-900 dark:text-white">
              {course.code}
            </h1>

            <p className="mt-1.5 max-w-[620px] text-[13.5px] leading-snug text-neutral-500 dark:text-neutral-400">
              {course.title}
            </p>

            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-neutral-400 dark:text-neutral-500">
              <Users className="h-3.5 w-3.5" strokeWidth={2} />
              {course.lecturer}
              <span className="h-[3px] w-[3px] shrink-0 rounded-full bg-neutral-300 dark:bg-neutral-600" />
              {course.students}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <StudentCourseStatChip
                value={String(course.resources.length)}
                label="Resources"
              />
              <StudentCourseStatChip
                value={course.semester ?? "N/A"}
                label="semester"
              />
            </div>
          </div>
        </div>

        <div className="flex rounded-full border border-neutral-200/70 bg-white p-1 shadow-sm dark:border-white/8 dark:bg-white/6">
          <StudentCourseTabButton
            label="Top Resources"
            active={activeTab === "resources"}
            onClick={() => onTabChange("resources")}
            icon={<FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />}
          />
          <StudentCourseTabButton
            label="All resources"
            active={activeTab === "all-resources"}
            onClick={() => onTabChange("all-resources")}
            icon={<Files className="h-3.5 w-3.5" strokeWidth={2} />}
          />
        </div>
      </section>

      {children}
    </div>
  );
}
