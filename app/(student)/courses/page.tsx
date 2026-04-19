import Link from "next/link";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";

import {
  allCourses,
  courseCategories as categories,
  myCourses,
} from "../_components/student-course-data";
import { DefaultImage } from "../_components/default-image";
import { StudentNotificationsTrigger } from "../_components/student-notifications";

function SectionHeader({
  title,
  href,
  action = "See All",
}: {
  title: string;
  href: string;
  action?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
        {title}
      </h2>
      <Link
        href={href}
        className="text-[14px] font-semibold text-indigo-600 transition hover:text-indigo-700"
      >
        {action}
      </Link>
    </div>
  );
}

function MobileCourseCard({
  course,
}: {
  course: (typeof myCourses)[number];
}) {
  return (
    <Link
      href={course.href}
      className="group block overflow-hidden rounded-[22px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition duration-200 hover:border-slate-300 hover:shadow-[0_16px_30px_rgba(15,23,42,0.08)]"
    >
      <div className="min-w-0 px-4 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-700 ring-1 ring-slate-200">
                {course.level}
              </span>

              <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                {course.resources} resources
              </span>
            </div>

            <h3 className="mt-2.5 text-[16px] font-semibold leading-[1.2] tracking-tight text-slate-950 transition group-hover:text-slate-900">
              {course.code}
            </h3>

            <p className="mt-1 line-clamp-1 text-[13px] text-slate-500">
              {course.title}
            </p>
          </div>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-slate-200 group-hover:text-slate-800">
            <ArrowRight className="h-3.5 w-3.5 rotate-[-45deg]" strokeWidth={2.4} />
          </div>
        </div>

        <div className="mt-3.5 space-y-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-700"
              style={{ width: `${course.progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-slate-700">
              {course.progress}% complete
            </span>
            <span className="text-[12px] text-slate-400">Track progress</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function ExploreCourseCard({
  course,
}: {
  course: (typeof allCourses)[number];
}) {
  return (
    <Link
      href={course.href}
      className="group flex items-center gap-3 rounded-[20px] border border-[#e2e8f0] bg-white px-4 py-3.5 shadow-[0_10px_26px_rgba(15,23,42,0.05)] transition duration-200 hover:border-slate-300 hover:shadow-[0_16px_34px_rgba(15,23,42,0.08)]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-[1.2] tracking-tight text-slate-950">
              {course.code}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-slate-700">
              {course.title}
            </p>
            <p className="mt-1.5 text-[12px] text-slate-500">{course.meta}</p>
          </div>

          <span className="inline-flex shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-700 ring-1 ring-slate-200">
            {course.badge}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function CoursesPage() {
  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      <section className="space-y-5 pt-1 md:hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[2.25rem] font-semibold leading-none tracking-tight text-slate-950">
              Courses
            </h1>
            <p className="pt-2 text-[15px] leading-6 text-slate-500">
              Your academic journey starts here.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
              iconClassName="h-[18px] w-[18px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-indigo-500"
              srLabel="Open notifications"
            />

            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="D"
              tone="violet"
              className="h-11 w-11 shrink-0 rounded-full border border-[#e2e8f0]"
            />
          </div>
        </div>

        <label className="group flex items-center gap-3 rounded-[18px] border border-[#e2e8f0] bg-white px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition focus-within:border-indigo-400">
          <Search className="h-[19px] w-[19px] text-slate-400 transition group-focus-within:text-indigo-600" />
          <input
            type="text"
            placeholder="Search courses..."
            className="w-full bg-transparent text-[15px] text-slate-800 outline-none placeholder:text-slate-400"
          />
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border-l border-slate-100 pl-3 text-slate-500">
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </div>
        </label>
      </section>

      <section className="space-y-4">
        <SectionHeader title="My Courses" href="/courses" />

        <div className="space-y-3">
          {myCourses.map((course) => (
            <MobileCourseCard key={course.href} course={course} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
          Explore All Courses
        </h2>

        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((category, index) => (
            <button
              key={category}
              type="button"
              className={`shrink-0 rounded-full border px-4 py-3 text-[13px] font-medium transition ${
                index === 0
                  ? "border-indigo-200 bg-indigo-600 text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                  : "border-[#e2e8f0] bg-white text-slate-600"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {allCourses.map((course) => (
            <ExploreCourseCard key={course.href} course={course} />
          ))}
        </div>
      </section>
    </div>
  );
}
