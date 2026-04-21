import { notFound } from "next/navigation";

import { StudentCourseResourceCard } from "../../../_components/student-course-resource-card";
import { getCourseDetailByCode } from "../../../_components/student-course-data";
import { StudentCourseShell } from "../../../_components/student-course-shell";

export default async function CourseResourcesPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const course = getCourseDetailByCode(courseCode);

  if (!course) {
    notFound();
  }

  return (
    <StudentCourseShell
      course={course}
      courseCode={courseCode}
      activeTab="resources"
      showResourceCta={false}
    >
      <section className="space-y-4">
        <div className="rounded-[var(--radius-lg)] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
            Full library
          </p>
          <h2 className="mt-2 text-[18px] font-medium text-[var(--student-text)]">
            All {course.code} resources
          </h2>
          <p className="mt-2 text-[13px] leading-7 text-[var(--student-text-muted)]">
            This hub holds the full collection for the course, including lecturer notes,
            revision packs, and downloadable materials.
          </p>
        </div>

        <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-4 lg:space-y-0">
          {course.resources.map((resource) => (
            <StudentCourseResourceCard key={resource.id} resource={resource} />
          ))}
        </div>
      </section>
    </StudentCourseShell>
  );
}
