import { notFound } from "next/navigation";

import { StudentCourseBookmarkCard } from "../../../_components/student-course-bookmark-card";
import { getCourseDetailByCode } from "../../../_components/student-course-data";
import { StudentCourseShell } from "../../../_components/student-course-shell";

export default async function CourseBookmarksPage({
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
    <StudentCourseShell course={course} courseCode={courseCode} activeTab="bookmarks">
      <section className="space-y-4">
        <div className="rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
            Saved for later
          </p>
          <h2 className="mt-2 text-[18px] font-medium text-[var(--student-text)]">
            Your bookmarked {course.code} content
          </h2>
          <p className="mt-2 text-[13px] leading-7 text-[var(--student-text-muted)]">
            Keep revision snippets, tricky questions, and AI summaries in one place so
            you can return to them before class or exams.
          </p>
        </div>

        <div className="space-y-3">
          {course.bookmarks.map((bookmark) => (
            <StudentCourseBookmarkCard key={bookmark.id} bookmark={bookmark} />
          ))}
        </div>
      </section>
    </StudentCourseShell>
  );
}
