import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { StudentCourseSummary } from "./student-course-data";
export function StudentMobileCourseCard({ course, compact = false }: { course: StudentCourseSummary; compact?: boolean }) {
 return <Link href={course.href} className={`flex items-center gap-3 border border-[var(--student-border)] bg-[var(--student-surface)] hover:bg-[var(--student-surface-alt)] ${compact ? "rounded-xl px-3 py-2.5" : "rounded-2xl p-4"}`}><div className="min-w-0 flex-1"><h2 className={`${compact ? "text-sm" : "text-[17px]"} font-bold`}>{course.code}</h2><p className={`${compact ? "mt-0.5 text-xs leading-4" : "mt-1 text-sm leading-5"} line-clamp-2 text-[var(--student-text-muted)]`}>{course.title}</p>{!compact ? <p className="mt-1.5 text-[11px] text-[var(--student-text-soft)]">{course.semesterValue === 2 ? "Second semester" : course.semesterValue === 1 ? "First semester" : "Semester not assigned"}</p> : null}</div><span className={`flex ${compact ? "h-7 w-7" : "h-9 w-9"} shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)]`}><ChevronRight size={compact ? 14 : 17} /></span></Link>;
}
