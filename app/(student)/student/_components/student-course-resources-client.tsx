"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, X } from "lucide-react";
import type { getStudentCourseResources } from "./student-course-detail-data";
import { StudentCourseResourceCard } from "./student-course-resource-card";
export function StudentCourseResourcesClient({ data }: { data: NonNullable<Awaited<ReturnType<typeof getStudentCourseResources>>> }) {
 const [searchOpen, setSearchOpen] = useState(Boolean(data.search));
 const base = `/student/courses/${encodeURIComponent(data.code)}/resources`;
 function href(type: string, page = 1) { const params = new URLSearchParams(); if (data.search) params.set("q", data.search); if (type !== "all") params.set("type", type); if (page > 1) params.set("page", String(page)); return params.size ? `${base}?${params}` : base; }
 const total = data.types.reduce((sum, type) => sum + type.count, 0);
 return <div className="mx-auto flex h-full min-h-0 max-w-[900px] flex-col">
  <header className="flex min-h-16 shrink-0 items-center gap-3 border-b border-[var(--student-border)] bg-[var(--student-surface)] px-3"><Link href={`/student/courses/${encodeURIComponent(data.code)}`} aria-label="Back to course" className="flex h-11 w-11 items-center justify-center rounded-full"><ArrowLeft size={22} /></Link><div className="min-w-0 flex-1 text-center"><h1 className="truncate text-base font-bold">{data.code}</h1><p className="mt-0.5 text-xs text-[var(--student-text-muted)]">Resources</p></div><button aria-label={searchOpen ? "Close search" : "Search resources"} aria-expanded={searchOpen} onClick={() => setSearchOpen(value => !value)} className="flex h-11 w-11 items-center justify-center rounded-full">{searchOpen ? <X size={19} /> : <Search size={19} />}</button></header>
  <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-[max(24px,env(safe-area-inset-bottom))]">
   {searchOpen && <form action={base} className="mb-3 flex min-h-12 items-center gap-2 rounded-2xl bg-[var(--student-surface-alt)] px-3"><Search size={16} className="shrink-0" />{data.activeType !== "all" && <input type="hidden" name="type" value={data.activeType} />}<input autoFocus name="q" defaultValue={data.search} maxLength={100} aria-label="Search resources" placeholder={`Search ${data.code}...`} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" /><button type="submit" className="min-h-11 px-1 text-sm font-bold">Search</button>{data.search && <Link href={data.activeType === "all" ? base : `${base}?type=${data.activeType}`} aria-label="Clear search"><X size={18} /></Link>}</form>}
   <nav aria-label="Resource type" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">{[{ value: "all", label: "All", count: total }, ...data.types].map(type => <Link key={type.value} href={href(type.value)} aria-current={data.activeType === type.value ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-[13px] font-bold ${data.activeType === type.value ? "border-[var(--student-text)] bg-[var(--student-text)] text-[var(--student-app-bg)]" : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)]"}`}>{type.label}<span className="text-[10px]">{type.count}</span></Link>)}</nav>
   <div className="grid gap-3 md:grid-cols-2">{data.resources.map(resource => <StudentCourseResourceCard key={resource.id} resource={resource} />)}</div>
   {!data.resources.length && <div className="py-16 text-center"><p className="text-sm font-semibold">{data.search ? "No matching resources" : "No resources yet"}</p><p className="mt-2 text-[13px] text-[var(--student-text-muted)]">{data.search ? "Try a different search or filter." : "Approved materials for this course will appear here."}</p></div>}
   {data.pages > 1 && <nav aria-label="Resource pages" className="mt-5 flex items-center justify-between gap-3 text-sm">{data.page > 1 ? <Link className="rounded-full border border-[var(--student-border)] px-4 py-3" href={href(data.activeType, data.page - 1)}>Previous</Link> : <span />}<span className="text-xs text-[var(--student-text-muted)]">{data.page} of {data.pages}</span>{data.page < data.pages ? <Link className="rounded-full border border-[var(--student-border)] px-4 py-3" href={href(data.activeType, data.page + 1)}>Next</Link> : <span />}</nav>}
  </div>
 </div>;
}
