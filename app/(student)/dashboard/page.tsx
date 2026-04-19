import Image from "next/image";
import Link from "next/link";
import {
  Calculator,
  ChevronRight,
  ClipboardList,
  FolderOpen,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

import {
  DefaultImage,
  defaultImageIcons,
} from "../_components/default-image";
import {
  StudentDashboardTimetableDesktop,
  StudentDashboardTimetableMobile,
} from "../_components/student-dashboard-timetable";
import { StudentNotificationsTrigger } from "../_components/student-notifications";

const quickActions = [
  {
    key: "resources",
    href: "/courses",
    label: "Resources",
    description: "Browse materials",
    icon: FolderOpen,
    iconWrap: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    iconCore: "bg-[#4f46e5]",
  },
  {
    key: "gpa",
    href: "/tools/gpa-calculator",
    label: "GPA",
    description: "Track results",
    icon: Calculator,
    iconWrap: "bg-slate-100 text-slate-700 ring-slate-200",
    iconCore: "bg-[#0f172a]",
  },
  {
    key: "summarizer",
    href: "/tools/ai-note-summarizer",
    label: "Summarizer",
    description: "Summarize notes",
    icon: Sparkles,
    iconWrap: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    iconCore: "bg-[#6366f1]",
  },
  {
    key: "upload",
    href: "/resources/cmp201-past-questions",
    label: "Past Qs",
    description: "Practice exams",
    icon: ClipboardList,
    iconWrap: "bg-slate-100 text-slate-700 ring-slate-200",
    iconCore: "bg-[#334155]",
  },
];

const recentResources = [
  {
    href: "/resources/cmp201-lecture-notes",
    code: "CMP 201",
    title: "Lecture Notes and Recursion Drill Pack",
    author: "Prof. A. Ibrahim",
    badge: "12 New",
    authorImageSrc: null,
  },
  {
    href: "/resources/mth205-past-questions",
    code: "MTH 205",
    title: "Past Questions and Worked Solutions",
    author: "Dr. R. Okafor",
    badge: "4 New",
    authorImageSrc: null,
  },
];

const updates = [
  {
    href: "/updates",
    tag: "PLATFORM",
    time: "2 hours ago",
    title: "Mid-Semester timetable resources are now organized",
    body: "Find exam prep notes, guides, and supporting files faster from the resources hub.",
  },
  {
    href: "/updates",
    tag: "RESOURCE",
    time: "Yesterday",
    title: "CMP 201 revision material updated",
    body: "A new recursion summary and binary tree practice set have been added for quick revision.",
  },
];

const articles = [
  {
    href: "/blog/how-to-pass-cmp-201",
    tag: "STUDY GUIDE",
    title: "How to Pass CMP 201: A Complete Study Guide",
    meta: "Jane Smith • 5 min read",
  },
  {
    href: "/blog/tech-week-events-you-shouldnt-miss",
    tag: "CAMPUS NEWS",
    title: "Tech Week 2024: Events You Shouldn't Miss",
    meta: "Admin • 3 min read",
  },
  {
    href: "/blog/5-ways-to-use-ai-to-study-smarter",
    tag: "AI TIPS",
    title: "5 Ways to Use AI to Study Smarter",
    meta: "Michael Chen • 4 min read",
  },
];

const todaySchedule = {
  dayLabel: "Today, Monday",
  summary: "You have 3 timetable items lined up today.",
  next: {
    title: "CMP 201 Lecture",
    courseCode: "CMP 201",
    time: "10:00 AM - 12:00 PM",
    status: "Starts in 35 mins",
    venue: "Room B12",
  },
  remainingCount: 2,
  items: [
    {
      title: "MTH 205 Tutorial",
      time: "1:00 PM - 2:00 PM",
      meta: "Tutorial Room 4",
    },
    {
      title: "Personal Revision Block",
      time: "7:00 PM - 8:30 PM",
      meta: "Created by you",
    },
  ],
};

function SectionHeading({
  title,
  href,
  action,
}: {
  title: string;
  href: string;
  action: string;
}) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-4">
      <h2 className="text-[16px] font-semibold tracking-tight text-slate-900">
        {title}
      </h2>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-700 transition hover:text-indigo-800"
      >
        {action}
        <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      <section className="space-y-4 pt-1 md:hidden">
        <div className="flex items-center justify-between gap-4">
          <DefaultImage
            alt="Student profile image"
            variant="avatar"
            initials="D"
            tone="violet"
            className="h-11 w-11 shrink-0 rounded-full"
          />

          <StudentNotificationsTrigger
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-transparent text-slate-700"
            iconClassName="h-[18px] w-[18px]"
            dotClassName="absolute right-[7px] top-[6px] h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_14px_rgba(99,102,241,0.55)]"
            srLabel="Open notifications"
          />
        </div>

        <div className="min-w-0 space-y-0.5">
          <p className="text-[13px] leading-none text-slate-500">Good evening,</p>
          <h1 className="truncate pt-1 text-[2rem] font-semibold leading-none tracking-tight text-slate-950">
            Dominic
          </h1>
          <p className="max-w-[16rem] pt-1.5 text-[13px] leading-5 text-slate-500">
            Ready to learn something new today?
          </p>
        </div>

        <label className="group flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition focus-within:border-indigo-400">
          <Search className="h-[18px] w-[18px] text-slate-400 transition group-focus-within:text-indigo-600" />
          <input
            type="text"
            placeholder="Search resources, materials, tools..."
            className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-slate-100 text-slate-600">
            <SlidersHorizontal className="h-[16px] w-[16px]" />
          </div>
        </label>
      </section>

      <section>
        <SectionHeading title="Quick Actions" href="/tools" action="View All" />

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.key}
                href={action.href}
                className="group relative overflow-hidden rounded-[18px] border border-[#e2e8f0] bg-white px-3 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_16px_34px_rgba(15,23,42,0.08)] sm:rounded-[20px] sm:px-4 sm:py-4"
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] p-[1px] ring-1 ${action.iconWrap} sm:h-11 sm:w-11 sm:rounded-[14px]`}
                  >
                    <div
                      className={`flex h-full w-full items-center justify-center rounded-[12px] shadow-sm sm:rounded-[13px] ${action.iconCore}`}
                    >
                      <Icon
                        className="h-[17px] w-[17px] text-white sm:h-[18px] sm:w-[18px]"
                        strokeWidth={2.15}
                      />
                    </div>
                  </div>

                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition group-hover:bg-indigo-50 group-hover:text-indigo-600 sm:h-8 sm:w-8">
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>

                <div className="mt-3 space-y-0.5 sm:mt-4 sm:space-y-1">
                  <h3 className="text-[13px] font-semibold tracking-tight text-slate-900 transition group-hover:text-indigo-700 sm:text-[14px]">
                    {action.label}
                  </h3>
                  <p className="line-clamp-2 text-[10px] leading-4 text-slate-500 sm:text-[12px] sm:leading-5">
                    {action.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <StudentDashboardTimetableMobile schedule={todaySchedule} />
      <StudentDashboardTimetableDesktop schedule={todaySchedule} />

      <section>
        <SectionHeading
          title="Recent Resources"
          href="/courses"
          action="View All"
        />

        <div className="grid gap-3 md:grid-cols-2">
          {recentResources.map((resource) => (
            <Link
              key={resource.href}
              href={resource.href}
              className="group relative overflow-hidden rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_18px_36px_rgba(15,23,42,0.08)]"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700 ring-1 ring-indigo-100">
                  {resource.code}
                </span>

                <span className="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">
                  {resource.badge}
                </span>
              </div>

              <h3 className="mt-3 line-clamp-2 text-[16px] font-semibold leading-[1.45] tracking-tight text-slate-950 transition group-hover:text-indigo-700">
                {resource.title}
              </h3>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex min-w-0 items-center gap-2.5 text-[12px] text-slate-600">
                  {resource.authorImageSrc ? (
                    <Image
                      src={resource.authorImageSrc}
                      alt={`${resource.author} profile image`}
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <DefaultImage
                      alt={`${resource.author} profile image`}
                      variant="avatar"
                      tone="blue"
                      icon={defaultImageIcons.avatar}
                      className="h-7 w-7 shrink-0 rounded-full ring-1 ring-slate-200"
                    />
                  )}
                  <span className="truncate font-medium">{resource.author}</span>
                </div>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="Latest Updates" href="/updates" action="View All" />

        <div className="grid gap-3 md:grid-cols-2">
          {updates.map((item) => (
            <Link
              key={`${item.tag}-${item.title}`}
              href={item.href}
              className="group relative overflow-hidden rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_18px_34px_rgba(15,23,42,0.08)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-700 ring-1 ring-slate-200">
                  {item.tag}
                </span>
                <span className="shrink-0 text-[11px] font-medium text-slate-500">
                  {item.time}
                </span>
              </div>

              <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-[1.45] tracking-tight text-slate-950 transition group-hover:text-indigo-700">
                {item.title}
              </h3>

              <p className="mt-2 line-clamp-3 text-[12.5px] leading-5 text-slate-600">
                {item.body}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[12px] font-medium text-slate-700">
                  Open update
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="Latest Articles" href="/blog" action="View Blog" />

        <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
          {articles.map((article) => (
            <Link
              key={article.href}
              href={article.href}
              className="group relative flex min-w-[260px] max-w-[260px] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_18px_36px_rgba(15,23,42,0.08)] sm:min-w-[300px] sm:max-w-[300px]"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700 ring-1 ring-indigo-100">
                  {article.tag}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Article
                </span>
              </div>

              <h3 className="mt-4 line-clamp-3 text-[16px] font-semibold leading-[1.5] tracking-tight text-slate-950 transition group-hover:text-indigo-700">
                {article.title}
              </h3>

              <p className="mt-3 text-[12.5px] leading-5 text-slate-500">
                {article.meta}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[12px] font-medium text-slate-700">
                  Read article
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
