import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  Calculator,
  ClipboardList,
  Code2,
  GraduationCap,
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
    href: "/courses",
    label: "My Courses",
    icon: GraduationCap,
    glow: "from-[#7c3aed]/26 via-[#4c1d95]/10 to-transparent",
    iconWrap:
      "bg-[linear-gradient(180deg,rgba(139,92,246,0.24),rgba(91,33,182,0.14))] text-violet-100 ring-violet-300/18",
    iconCore: "bg-[linear-gradient(180deg,#8b5cf6,#6d28d9)]",
  },
  {
    href: "/tools/gpa-calculator",
    label: "GPA Calculator",
    icon: Calculator,
    glow: "from-[#14b8a6]/24 via-[#0f766e]/10 to-transparent",
    iconWrap:
      "bg-[linear-gradient(180deg,rgba(20,184,166,0.24),rgba(15,118,110,0.12))] text-teal-100 ring-teal-300/18",
    iconCore: "bg-[linear-gradient(180deg,#14b8a6,#0f766e)]",
  },
  {
    href: "/tools/ai-note-summarizer",
    label: "AI Summarizer",
    icon: Sparkles,
    glow: "from-[#38bdf8]/22 via-[#1d4ed8]/10 to-transparent",
    iconWrap:
      "bg-[linear-gradient(180deg,rgba(56,189,248,0.22),rgba(29,78,216,0.12))] text-sky-100 ring-sky-300/18",
    iconCore: "bg-[linear-gradient(180deg,#38bdf8,#2563eb)]",
  },
  {
    href: "/courses/CSC101/resources",
    label: "Upload Material",
    icon: ClipboardList,
    glow: "from-[#f59e0b]/24 via-[#92400e]/10 to-transparent",
    iconWrap:
      "bg-[linear-gradient(180deg,rgba(245,158,11,0.24),rgba(146,64,14,0.12))] text-amber-100 ring-amber-300/18",
    iconCore: "bg-[linear-gradient(180deg,#f59e0b,#b45309)]",
  },
];

const recentCourses = [
  {
    href: "/courses/CMP201",
    code: "CMP 201",
    title: "Data Structures & Algorithms",
    lecturer: "Prof. A. Ibrahim",
    badge: "12 New",
    lecturerImageSrc: null,
  },
  {
    href: "/courses/MTH205",
    code: "MTH 205",
    title: "Linear Algebra for Computing",
    lecturer: "Dr. R. Okafor",
    badge: "4 New",
    lecturerImageSrc: null,
  },
];

const updates = [
  {
    href: "/updates",
    tag: "DEPARTMENT",
    time: "2 hours ago",
    title: "Mid-Semester Exam Timetable Released",
    body: "Check the updated timetable for 200 Level",
  },
  {
    href: "/updates",
    tag: "COURSE",
    time: "Yesterday",
    title: "CMP 201 assignment deadline moved",
    body: "Submission now closes on Friday at 11:59 PM. Review the updated instructions before uploading.",
  },
];

const articles = [
  {
    href: "/blog/how-to-pass-cmp-201",
    tag: "STUDY GUIDE",
    title: "How to Pass CMP 201: A Complete Study Guide",
    meta: "Jane Smith | 5 min read",
    imageSrc: null,
    imageTone: "violet" as const,
  },
  {
    href: "/blog/tech-week-events-you-shouldnt-miss",
    tag: "CAMPUS NEWS",
    title: "Tech Week 2024: Events You Shouldn't Miss",
    meta: "Admin | 3 min read",
    imageSrc: null,
    imageTone: "violet" as const,
  },
  {
    href: "/blog/5-ways-to-use-ai-to-study-smarter",
    tag: "AI TIPS",
    title: "5 Ways to Use AI to Study Smarter",
    meta: "Michael Chen | 4 min read",
    imageSrc: null,
    imageTone: "violet" as const,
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
    <div className="mb-3 flex items-center justify-between gap-4">
      <h2 className="text-[16px] font-semibold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h2>
      <Link
        href={href}
        className="text-[13px] font-semibold text-violet-700 transition hover:text-violet-800 dark:text-[#8b3dff] dark:hover:text-violet-200"
      >
        {action}
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-5 pb-2">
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
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-transparent text-zinc-100"
            iconClassName="h-[18px] w-[18px]"
            dotClassName="absolute right-[7px] top-[6px] h-2 w-2 rounded-full bg-violet-500 shadow-[0_0_14px_rgba(139,92,246,0.95)]"
            srLabel="Open notifications"
          />
        </div>

        <div className="min-w-0 space-y-0.5">
          <p className="text-[13px] leading-none text-zinc-400">Good evening,</p>
          <h1 className="truncate pt-1 text-[2rem] font-semibold leading-none tracking-tight text-white">
            Dominic 👋
          </h1>
          <p className="max-w-[16rem] pt-1.5 text-[13px] leading-5 text-zinc-500">
            Ready to learn something new today?
          </p>
        </div>

        <label className="group flex items-center gap-3 rounded-[16px] border border-white/[0.05] bg-[#0d0b1b] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition focus-within:border-violet-400/35">
          <Search className="h-[18px] w-[18px] text-zinc-500 transition group-focus-within:text-violet-300" />
          <input
            type="text"
            placeholder="Search courses, materials, tools..."
            className="w-full bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-500"
          />
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#170d2f] text-violet-400">
            <SlidersHorizontal className="h-[16px] w-[16px]" />
          </div>
        </label>
      </section>

      <section>
        <SectionHeading title="Quick Actions" href="/tools" action="View All" />

        <div className="grid grid-cols-4 gap-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex flex-col items-center gap-2.5"
              >
                <div className="relative flex h-[78px] w-full items-center justify-center overflow-hidden rounded-[18px] border border-white/8 bg-[linear-gradient(180deg,#12111d_0%,#0c0b14_100%)] shadow-[0_14px_28px_rgba(0,0,0,0.24)] transition duration-200 hover:-translate-y-0.5 hover:border-violet-400/20 hover:shadow-[0_18px_34px_rgba(76,29,149,0.2)]">
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${action.glow}`}
                  />
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.1),transparent_48%)]" />
                  <div
                    className={`relative flex h-[52px] w-[52px] items-center justify-center rounded-[18px] p-[1px] ring-1 ${action.iconWrap}`}
                  >
                    <div className="absolute inset-[1px] rounded-[17px] bg-[linear-gradient(180deg,rgba(255,255,255,0.14),rgba(255,255,255,0.02))]" />
                    <div
                      className={`relative flex h-full w-full items-center justify-center rounded-[17px] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_rgba(0,0,0,0.2)] ${action.iconCore}`}
                    >
                      <Icon className="h-5 w-5 text-white" strokeWidth={2.15} />
                    </div>
                  </div>
                </div>

                <span className="w-full truncate px-0.5 text-center text-[9.5px] font-medium leading-none tracking-[-0.01em] text-zinc-300 sm:text-[10px]">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <StudentDashboardTimetableMobile schedule={todaySchedule} />
      <StudentDashboardTimetableDesktop schedule={todaySchedule} />

      <section>
        <SectionHeading title="Recent Courses" href="/courses" action="View All" />

        <div className="grid gap-3 md:grid-cols-2">
          {recentCourses.map((course) => (
            <Link
              key={course.href}
              href={course.href}
              className="group flex items-center gap-3 rounded-[20px] border border-violet-500/10 bg-[linear-gradient(180deg,#0f0b1d_0%,#0b0916_100%)] px-3.5 py-3 shadow-[0_14px_36px_rgba(0,0,0,0.32)] transition hover:border-violet-400/20 hover:bg-[linear-gradient(180deg,#120d22_0%,#0d0a19_100%)] sm:px-4"
            >
              <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-[linear-gradient(135deg,#7c3aed_0%,#2563eb_100%)] shadow-[0_16px_34px_rgba(37,99,235,0.24)]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.22),transparent_48%)]" />
                <Code2 className="relative z-10 h-7 w-7 text-white" strokeWidth={2.2} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex max-w-fit items-center rounded-full bg-violet-500/14 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200">
                    {course.code}
                  </span>

                  <span className="inline-flex shrink-0 items-center rounded-full bg-violet-500/14 px-2.5 py-1 text-[10px] font-medium text-violet-200">
                    {course.badge}
                  </span>
                </div>

                <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.3] text-white">
                  {course.title}
                </h3>

                <div className="mt-2 flex items-center gap-2 text-[12px] text-zinc-400">
                  {course.lecturerImageSrc ? (
                    <Image
                      src={course.lecturerImageSrc}
                      alt={`${course.lecturer} profile image`}
                      width={24}
                      height={24}
                      className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-white/8"
                    />
                  ) : (
                    <DefaultImage
                      alt={`${course.lecturer} profile image`}
                      variant="avatar"
                      tone="blue"
                      icon={defaultImageIcons.avatar}
                      className="h-6 w-6 shrink-0 rounded-full ring-1 ring-white/8"
                    />
                  )}
                  <span className="truncate">{course.lecturer}</span>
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
              className="group block rounded-[18px] border border-violet-500/10 bg-[linear-gradient(180deg,#0f0b1d_0%,#0b0916_100%)] px-3 py-3 shadow-[0_14px_32px_rgba(0,0,0,0.28)] transition hover:border-violet-400/18 hover:bg-[linear-gradient(180deg,#120d22_0%,#0d0a19_100%)]"
            >
              <div className="flex items-start gap-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-violet-500/12 text-violet-300 ring-1 ring-violet-400/10">
                  <Bell className="h-4.5 w-4.5" strokeWidth={2.1} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex max-w-fit items-center rounded-full bg-violet-500/14 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200">
                      {item.tag}
                    </span>

                    <span className="shrink-0 text-[10px] text-zinc-500">
                      {item.time}
                    </span>
                  </div>

                  <h3 className="mt-1.5 line-clamp-2 text-[14px] font-semibold leading-[1.35] text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-[1.45] text-zinc-400">
                    {item.body}
                  </p>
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
              className="group min-w-[240px] max-w-[240px] overflow-hidden rounded-[20px] border border-violet-500/10 bg-[linear-gradient(180deg,#0f0b1d_0%,#0b0916_100%)] shadow-[0_14px_30px_rgba(0,0,0,0.26)] transition hover:border-violet-400/18 hover:bg-[linear-gradient(180deg,#120d22_0%,#0d0a19_100%)] sm:min-w-[290px] sm:max-w-[290px]"
            >
              {article.imageSrc ? (
                <div className="relative h-[150px]">
                  <Image
                    src={article.imageSrc}
                    alt={`${article.title} cover image`}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.04)_0%,rgba(0,0,0,0.28)_100%)]" />
                  <div className="absolute left-3 top-3">
                    <span className="inline-flex rounded-full bg-[#1c1036]/88 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-violet-200 ring-1 ring-violet-300/10">
                      {article.tag}
                    </span>
                  </div>
                </div>
              ) : (
                <DefaultImage
                  alt={`${article.title} cover image`}
                  title={article.title}
                  subtitle={article.meta}
                  badge={article.tag}
                  tone={article.imageTone}
                  icon={defaultImageIcons.article}
                  className="h-[150px]"
                />
              )}

              <div className="px-3.5 pb-3.5 pt-3">
                <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.4] text-white transition group-hover:text-violet-100">
                  {article.title}
                </h3>

                <p className="mt-2 text-[12px] text-zinc-400">{article.meta}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
