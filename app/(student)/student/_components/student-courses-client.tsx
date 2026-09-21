"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { StudentMobileCourseCard } from "./student-mobile-course-card";
import { StudentAccountMenuTrigger } from "./student-account-drawer";
import type { StudentCourseSummary } from "./student-course-data";
export function StudentCoursesClient({ courses, levels, initialLevel, needsUniversity }: { courses: StudentCourseSummary[]; levels: { code: string; label: string }[]; initialLevel: string; needsUniversity: boolean }) {
 const [search, setSearch] = useState("");
 const [level, setLevel] = useState(levels.some(item => item.code === initialLevel) ? initialLevel : "all");
 const [visible, setVisible] = useState(20);
 const filtered = useMemo(() => { const q = search.trim().toLowerCase(); return courses.filter(course => (level === "all" || course.levelCode === level) && (!q || `${course.code} ${course.title}`.toLowerCase().includes(q))); }, [courses, level, search]);
 return <div className="mx-auto max-w-[800px] px-4 pt-3 pb-24 md:pb-8">
  <header className="flex items-center justify-between"><h1 className="text-[26px] font-bold">Courses</h1><StudentAccountMenuTrigger className="flex h-11 w-11 items-center justify-center rounded-full" imageClassName="h-10 w-10 rounded-full object-cover" fallbackClassName="h-10 w-10 rounded-full" /></header>
  <label className="mt-4 flex min-h-12 items-center gap-2.5 rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5"><Search size={18} className="shrink-0 text-[var(--student-text-soft)]" /><input aria-label="Search courses" placeholder="Search your courses..." value={search} onChange={event => { setSearch(event.target.value); setVisible(20); }} className="min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none" />{search && <button onClick={() => { setSearch(""); setVisible(20); }} aria-label="Clear course search" className="flex h-10 w-8 items-center justify-center"><X size={16} /></button>}</label>
  <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Course level">{[{ code: "all", label: "All levels" }, ...levels].map(item => <button key={item.code} aria-pressed={level === item.code} onClick={() => { setLevel(item.code); setVisible(20); }} className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-[13px] font-bold ${level === item.code ? "bg-[var(--student-text)] text-[var(--student-app-bg)]" : "bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]"}`}>{item.label}</button>)}</div>
  <div className="mt-4 grid gap-3 md:grid-cols-2">{filtered.slice(0, visible).map(course => <StudentMobileCourseCard key={course.id} course={course} />)}</div>
  {!filtered.length && <div className="py-16 text-center text-sm text-[var(--student-text-muted)]"><p>{needsUniversity ? "Choose your university to find courses." : search ? `No courses match "${search}"` : level !== "all" ? "No courses found at this level. Try All levels." : "No courses found for your university."}</p>{needsUniversity && <Link href="/student/settings/university" className="mt-3 inline-flex min-h-11 items-center font-bold underline">Update university</Link>}</div>}
  {filtered.length > visible && <button onClick={() => setVisible(value => value + 20)} className="mt-4 min-h-12 w-full rounded-full bg-[var(--student-surface-alt)] text-sm font-semibold">View more courses</button>}
 </div>;
}
