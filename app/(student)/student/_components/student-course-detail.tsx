"use client";

import { useMemo, useState } from "react";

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
        <ResourcesFeed
          resources={topResources}
          emptyTitle="No top resources yet"
          emptyMessage="Approved materials for this course will appear here."
        />
      ) : null}

      {activeTab === "all-resources" ? (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4 rounded-[22px] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8">
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold text-[var(--student-text)]">
                All resources
              </h2>
              <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
                Browse every approved {course.code} material in one feed.
              </p>
            </div>
            <span className="shrink-0 text-[12px] text-[var(--student-text-muted)]">
              {course.notesFound}
            </span>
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
      <div className="rounded-[22px] bg-[var(--student-surface)] px-4 py-10 text-center shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8">
        <h3 className="text-[15px] font-medium text-[var(--student-text)]">
          {emptyTitle}
        </h3>
        <p className="mt-1 text-[12px] leading-6 text-[var(--student-text-muted)]">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {resources.map((resource) => (
        <StudentCourseResourceCard key={resource.id} resource={resource} />
      ))}
    </div>
  );
}
