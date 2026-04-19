import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  Download,
  Funnel,
  Share2,
  X,
} from "lucide-react";

import type { StudentCourseDetail, StudentCourseResource } from "./student-course-data";

function CourseTab({
  label,
  active = false,
}: {
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className={`relative pb-2.5 text-[13px] font-medium transition ${
        active ? "text-blue-600 dark:text-blue-400" : "text-slate-400 dark:text-slate-500"
      }`}
    >
      {label}
      {active ? (
        <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-blue-600 dark:bg-blue-400" />
      ) : null}
    </button>
  );
}

function CourseFilterChip({
  label,
  active = false,
  withClose = false,
}: {
  label: string;
  active?: boolean;
  withClose?: boolean;
}) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition ${
        active
          ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
          : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
      }`}
    >
      {label}
      {withClose ? <X className="h-3 w-3" strokeWidth={2.5} /> : null}
    </button>
  );
}

function ResourceThumb() {
  return (
    <div className="flex h-[60px] w-[52px] shrink-0 flex-col overflow-hidden rounded-[10px] border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
      <div className="flex flex-1 flex-col items-center justify-center gap-1 p-2">
        <div className="h-[2px] w-7 rounded-full bg-slate-300 dark:bg-slate-600" />
        <div className="h-[2px] w-5 rounded-full bg-slate-300 dark:bg-slate-600" />
        <div className="h-[2px] w-4 rounded-full bg-slate-300 dark:bg-slate-600" />
      </div>
      <div className="bg-slate-900 px-1.5 py-[3px] text-center text-[8px] font-medium uppercase tracking-[0.08em] text-white dark:bg-slate-950">
        Notes
      </div>
    </div>
  );
}

function CourseResourceCard({
  resource,
}: {
  resource: StudentCourseResource;
}) {
  return (
    <article className="flex items-center gap-3.5 rounded-[var(--radius-lg)] border border-slate-200 bg-white px-4 py-3.5 transition hover:border-slate-300 dark:border-slate-700/60 dark:bg-slate-900 dark:hover:border-slate-600">
      <ResourceThumb />

      <div className="min-w-0 flex-1">
        <span className="mb-1.5 inline-flex rounded-[5px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          {resource.label}
        </span>

        <h3 className="line-clamp-2 text-[14px] font-medium leading-[1.35] text-slate-900 dark:text-slate-100">
          {resource.title}
        </h3>

        <p className="mt-1 text-[12px] leading-relaxed text-slate-400 dark:text-slate-500">
          {resource.author} · {resource.addedAt}
          <br />
          {resource.downloads} · {resource.size}
        </p>
      </div>

      <button
        type="button"
        aria-label={`Download ${resource.title}`}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-slate-600"
      >
        <Download className="h-[15px] w-[15px]" strokeWidth={2} />
      </button>
    </article>
  );
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-[8px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] dark:border-slate-700 dark:bg-slate-800">
      <span className="font-medium text-slate-900 dark:text-slate-100">{value}</span>
      <span className="text-slate-400 dark:text-slate-500">{label}</span>
    </div>
  );
}

export function StudentCourseDetailPage({
  course,
  courseCode,
}: {
  course: StudentCourseDetail;
  courseCode: string;
}) {
  return (
    <div className="space-y-6 pb-8">
      {/* Top navigation */}
      <section className="space-y-6 pt-1">
        <div className="flex items-center justify-between">
          <Link
            href="/courses"
            aria-label="Back to courses"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>

          <button
            type="button"
            aria-label="Share course"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {/* Hero */}
        <div className="flex items-start gap-5">
          <div className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-[20px] border border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-400">
            <span className="text-[26px] font-medium">&lt;/&gt;</span>
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center rounded-[6px] border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              {course.level}
            </span>

            <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-slate-900 dark:text-slate-100">
              {course.code}
            </h1>

            <p className="mt-1.5 text-[14px] leading-[1.5] text-slate-500 dark:text-slate-400">
              {course.title}
            </p>

            <p className="mt-2 flex items-center gap-1.5 text-[13px] text-slate-400 dark:text-slate-500">
              {course.lecturer}
              <span className="inline-block h-[3px] w-[3px] rounded-full bg-slate-300 dark:bg-slate-600" />
              {course.students}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <StatChip value="42" label="resources" />
              <StatChip value="8" label="weeks left" />
              <StatChip value="2nd" label="semester" />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 border-b border-slate-200 dark:border-slate-700/60">
          {["Overview", "Resources", "Announcements"].map((tab) => (
            <div key={tab} className="px-4 first:pl-0">
              <CourseTab label={tab} active={tab === "Resources"} />
            </div>
          ))}
        </div>
      </section>

      {/* Resources section */}
      <section className="space-y-4">
        {/* Filter row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
            >
              <Funnel className="h-[13px] w-[13px]" strokeWidth={2} />
              Filter
            </button>

            {course.filters.map((filter) => (
              <CourseFilterChip
                key={filter}
                label={filter}
                active
                withClose
              />
            ))}
          </div>

          <button
            type="button"
            className="hidden text-[12px] font-medium text-blue-600 dark:text-blue-400 md:inline-flex"
          >
            Clear all
          </button>
        </div>

        {/* Meta row */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] text-slate-400 dark:text-slate-500">
            {course.notesFound}
          </p>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
          >
            <ArrowUpDown className="h-[13px] w-[13px]" strokeWidth={2} />
            Latest
          </button>
        </div>

        {/* Cards */}
        <div className="space-y-2.5">
          {course.resources.map((resource) => (
            <CourseResourceCard key={resource.id} resource={resource} />
          ))}
        </div>

        {/* Pro banner */}
        <div className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-blue-100 bg-blue-50 p-5 dark:border-blue-900/60 dark:bg-blue-950/40">
          <div className="min-w-0">
            <p className="text-[18px]">👑</p>
            <h2 className="mt-2 text-[16px] font-medium text-blue-900 dark:text-blue-100">
              Unlock all {course.code} resources
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-blue-700/70 dark:text-blue-300/70">
              Access premium study materials, past exams, and tutor-verified notes.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex shrink-0 rounded-[10px] bg-blue-600 px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            Go Pro
          </button>
        </div>

        {/* Mobile clear all */}
        <div className="md:hidden">
          <button type="button" className="text-[12px] font-medium text-blue-600 dark:text-blue-400">
            Clear all
          </button>
        </div>

        {/* Desktop overview card */}
        <div className="hidden rounded-[var(--radius-lg)] border border-slate-200 bg-white p-5 dark:border-slate-700/60 dark:bg-slate-900 md:block">
          <h2 className="text-[16px] font-medium text-slate-900 dark:text-slate-100">
            Course overview
          </h2>
          <p className="mt-2 text-[13px] leading-7 text-slate-500 dark:text-slate-400">
            {course.code} focuses on core concepts, revision materials, and downloadable notes.
            This page is wired from the course listing — selecting a course opens its matching
            resource hub directly.
          </p>
          <div className="mt-4">
            <Link
              href={`/courses/${courseCode}/resources`}
              className="inline-flex rounded-[8px] border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
            >
              Open nested resources route
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}