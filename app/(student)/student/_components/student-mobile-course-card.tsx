import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { StudentCourseSummary } from "./student-course-data";
export function StudentMobileCourseCard({ course }: { course: StudentCourseSummary }) {
 return <Link href={course.href} className="flex items-center gap-3 rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] p-4 hover:bg-[var(--student-surface-alt)]"><div className="min-w-0 flex-1"><h2 className="text-[17px] font-bold">{course.code}</h2><p className="mt-1 line-clamp-2 text-sm leading-5 text-[var(--student-text-muted)]">{course.title}</p><p className="mt-1.5 text-[11px] text-[var(--student-text-soft)]">{course.semesterValue === 2 ? "Second semester" : course.semesterValue === 1 ? "First semester" : "Semester not assigned"}</p></div><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)]"><ChevronRight size={17} /></span></Link>;
}
