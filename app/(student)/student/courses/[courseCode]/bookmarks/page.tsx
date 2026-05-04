import { notFound } from "next/navigation";

import { StudentCourseBookmarkCard } from "../../../_components/student-course-bookmark-card";
import { getStudentCourseDetail } from "../../../_components/student-course-detail-data";
import { StudentCourseShell } from "../../../_components/student-course-shell";

export default async function CourseBookmarksPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const course = await getStudentCourseDetail(courseCode, {
    bookmarkTake: 50,
    resourceTake: 6,
  });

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

        {course.bookmarks.length > 0 ? (
          <div className="space-y-3">
            {course.bookmarks.map((bookmark) => (
              <StudentCourseBookmarkCard key={bookmark.id} bookmark={bookmark} />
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
    </StudentCourseShell>
  );
}
