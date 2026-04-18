import Link from "next/link";
import { StudentPageShell } from "../../_components/student-shell";

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const normalizedCode = courseCode.toUpperCase();

  return (
    <StudentPageShell
      eyebrow="Course Overview"
      title={normalizedCode}
      description={`This dynamic course page is ready for course-specific content such as lecturer information, syllabus, assessments, attendance, and schedules for ${normalizedCode}.`}
    >
      <div className="rounded-3xl border border-slate-200/80 bg-white/88 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-white/[0.04] dark:shadow-[0_18px_50px_rgba(0,0,0,0.24)]">
        <p className="text-sm leading-7 text-slate-600 dark:text-zinc-400">
          Route param: <span className="font-semibold text-slate-950 dark:text-white">{courseCode}</span>
        </p>
        <div className="mt-4">
          <Link
            href={`/courses/${courseCode}/resources`}
            className="inline-flex rounded-full bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            View course resources
          </Link>
        </div>
      </div>
    </StudentPageShell>
  );
}
