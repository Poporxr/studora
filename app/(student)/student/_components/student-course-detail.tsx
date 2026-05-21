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
  const {
    paginatedItems: paginatedResources,
    safePage,
    setCurrentPage,
    totalPages,
  } = usePaginatedItems(course.resources, ALL_RESOURCES_PAGE_SIZE);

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
            <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
              Curated picks
            </p>
            <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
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
          <div className="rounded-2xl border border-neutral-100 bg-white px-4 py-3.5 dark:border-white/8 dark:bg-[#1A1A19]">
            <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-neutral-900 dark:text-neutral-50">
                All resources
              </h2>
              <p className="mt-0.5 text-[12px] leading-5 text-neutral-400 dark:text-neutral-500">
                Every approved {course.code} material in one feed.
              </p>
            </div>
              {course.notesFound ? (
                <span className="shrink-0 rounded-full border border-neutral-100 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 dark:border-white/8 dark:bg-white/5 dark:text-neutral-300">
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
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/60 px-6 py-12 text-center dark:border-white/10 dark:bg-white/3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-neutral-100 bg-white shadow-sm dark:border-white/8 dark:bg-white/5">
          <BookOpen className="h-5 w-5 text-neutral-400" strokeWidth={2} />
        </span>
        <div>
          <h3 className="text-[14px] font-semibold text-neutral-700 dark:text-neutral-200">
            {emptyTitle}
          </h3>
          <p className="mt-0.5 text-[12px] leading-5 text-neutral-400 dark:text-neutral-500">
            {emptyMessage}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {resources.map((resource) => (
        <StudentCourseResourceCard key={resource.id} resource={resource} />
      ))}
    </div>
  );
}
