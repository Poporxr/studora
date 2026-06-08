"use client";

import { useMemo, useState } from "react";
import { BookOpen } from "lucide-react";

import type { StudentCourseDetail } from "./student-course-data";
import { StudentCourseResourceCard } from "./student-course-resource-card";
import { StudentCourseResourcesPagination } from "./student-course-resources-pagination";
import { StudentCourseShell } from "./student-course-shell";
import { usePaginatedItems } from "./use-paginated-items";

const ALL_RESOURCES_PAGE_SIZE = 6;
const TOP_RESOURCES_LIMIT = 4;

type CourseDetailTab = "resources" | "all-resources";

export function StudentCourseDetailPage({
  course,
  courseCode,
}: {
  course: StudentCourseDetail;
  courseCode: string;
}) {
  const [activeTab, setActiveTab] = useState<CourseDetailTab>("resources");

  const topResources = useMemo(
    () => course.resources.slice(0, TOP_RESOURCES_LIMIT),
    [course.resources],
  );

  const { paginatedItems: paginatedResources, safePage, setCurrentPage, totalPages } =
    usePaginatedItems(course.resources, ALL_RESOURCES_PAGE_SIZE);

  return (
    <StudentCourseShell
      course={course}
      courseCode={courseCode}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === "resources" ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between pb-1">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-slate-400 dark:text-white/25">
              Curated picks
            </p>
            <span className="text-[11px] text-slate-400 dark:text-white/25">
              Top {TOP_RESOURCES_LIMIT}
            </span>
          </div>

          <ResourcesFeed
            resources={topResources}
            emptyTitle="No top resources yet"
            emptyMessage="Approved materials for this course will appear here."
          />
        </section>
      ) : null}

      {activeTab === "all-resources" ? (
        <section className="space-y-3">
          {/* Header card */}
          <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-sm dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-slate-950 dark:text-white">
                  All resources
                </h2>
                <p className="mt-0.5 text-[12px] leading-5 text-slate-500 dark:text-white/40">
                  Every approved {course.code} material in one feed.
                </p>
              </div>
              {course.notesFound ? (
                <span className="shrink-0 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/55">
                  {course.notesFound}
                </span>
              ) : null}
            </div>
          </div>

          <ResourcesFeed
            resources={paginatedResources}
            emptyTitle="No resources yet"
            emptyMessage="Approved materials for this course will appear here."
          />

          <StudentCourseResourcesPagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </section>
      ) : null}
    </StudentCourseShell>
  );
}

function ResourcesFeed({
  resources,
  emptyTitle,
  emptyMessage,
}: {
  resources: StudentCourseDetail["resources"];
  emptyTitle: string;
  emptyMessage: string;
}) {
  if (resources.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200/80 bg-white px-6 py-12 text-center dark:border-white/[0.08] dark:bg-white/[0.02]">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.04]">
          <BookOpen className="h-5 w-5 text-slate-400 dark:text-white/25" strokeWidth={2} />
        </span>
        <div>
          <h3 className="text-[14px] font-semibold text-slate-700 dark:text-white/65">{emptyTitle}</h3>
          <p className="mt-0.5 text-[12px] leading-5 text-slate-400 dark:text-white/30">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {resources.map((resource) => (
        <StudentCourseResourceCard key={resource.id} resource={resource} />
      ))}
    </div>
  );
}
