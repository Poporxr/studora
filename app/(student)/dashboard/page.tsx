import Link from "next/link";
import {
  Bell,
  BookOpen,
  Calculator,
  ClipboardList,
  Code2,
  GraduationCap,
  Sparkles,
  Trophy,
  Upload,
} from "lucide-react";

const quickActions = [
  {
    href: "/courses",
    label: "My Courses",
    icon: GraduationCap,
    glow: "from-[#7c3aed] via-[#5b21b6] to-[#1a103d]",
  },
  {
    href: "/tools/gpa-calculator",
    label: "GPA Calculator",
    icon: Calculator,
    glow: "from-[#0f766e] via-[#14b8a6] to-[#07252a]",
  },
  {
    href: "/tools/ai-note-summarizer",
    label: "AI Summarizer",
    icon: Sparkles,
    glow: "from-[#1d4ed8] via-[#38bdf8] to-[#09162f]",
  },
  {
    href: "/courses/CSC101/resources",
    label: "Upload Material",
    icon: ClipboardList,
    glow: "from-[#92400e] via-[#f59e0b] to-[#2b1605]",
  },
];

const recentCourses = [
  {
    href: "/courses/CMP201",
    code: "CMP 201",
    title: "Data Structures & Algorithms",
    lecturer: "Prof. A. Ibrahim",
    badge: "12 New",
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
];

const articles = [
  {
    href: "/blog/how-to-pass-cmp-201",
    tag: "STUDY GUIDE",
    title: "How to Pass CMP 201: A Complete Study Guide",
    meta: "Jane Smith | 5 min read",
    image:
      "bg-[linear-gradient(180deg,rgba(16,8,35,0.1),rgba(16,8,35,0.55)),radial-gradient(circle_at_top_right,rgba(168,85,247,0.4),transparent_35%),linear-gradient(135deg,#1b102f,#0b0a18)]",
  },
  {
    href: "/blog/tech-week-events-you-shouldnt-miss",
    tag: "CAMPUS NEWS",
    title: "Tech Week 2024: Events You Shouldn't Miss",
    meta: "Admin | 3 min read",
    image:
      "bg-[linear-gradient(180deg,rgba(3,8,22,0.05),rgba(3,8,22,0.5)),radial-gradient(circle_at_top_right,rgba(16,185,129,0.28),transparent_34%),linear-gradient(135deg,#0c1f23,#0b0a18)]",
  },
  {
    href: "/blog/5-ways-to-use-ai-to-study-smarter",
    tag: "AI TIPS",
    title: "5 Ways to Use AI to Study Smarter",
    meta: "Michael Chen | 4 min read",
    image:
      "bg-[linear-gradient(180deg,rgba(8,10,24,0.08),rgba(8,10,24,0.58)),radial-gradient(circle_at_top_right,rgba(59,130,246,0.24),transparent_34%),linear-gradient(135deg,#101935,#0b0a18)]",
  },
];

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
      <section>
        <SectionHeading title="Quick Actions" href="/tools" action="View All" />

        <div className="grid grid-cols-4 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex flex-col items-center gap-2"
              >
                <div
                  className={`relative flex h-[78px] w-full items-center justify-center overflow-hidden rounded-[18px] border border-slate-200/80 bg-gradient-to-br ${action.glow} shadow-[0_10px_24px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.55)] dark:border-white/[0.06] dark:shadow-[0_8px_24px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.06)]`}
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.14),transparent_45%)]" />
                  <Icon className="relative h-6 w-6 text-white" strokeWidth={2.2} />
                </div>
                <span className="w-full truncate text-center text-[10px] font-medium leading-4 text-slate-700 dark:text-zinc-100 sm:text-[11px]">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[18px] border border-violet-200 bg-[linear-gradient(135deg,#ede9fe_0%,#e0e7ff_55%,#f8fafc_100%)] p-4 shadow-[0_18px_48px_rgba(124,58,237,0.12)] dark:border-violet-400/18 dark:bg-[linear-gradient(135deg,#341064_0%,#241245_55%,#15122d_100%)] dark:shadow-[0_18px_55px_rgba(38,9,79,0.38)]">
        <div className="absolute right-[-0.6rem] top-[-0.4rem] h-24 w-24 rounded-full bg-violet-300/20 blur-2xl" />
        <div className="absolute bottom-[-1.5rem] right-4 h-24 w-24 rounded-full bg-blue-300/10 blur-2xl dark:bg-blue-400/10" />

        <div className="relative space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white/70 text-violet-700 dark:bg-white/8 dark:text-violet-100">
                <Trophy className="h-5 w-5" strokeWidth={2.1} />
              </span>

              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-950 dark:text-white">
                  Your Progress
                </h2>
                <p className="text-[13px] text-slate-600 dark:text-violet-100/70">This Week</p>
              </div>
            </div>

            <div className="relative flex h-[74px] w-[74px] items-center justify-center rounded-[18px] border border-violet-200 bg-white/40 text-violet-700 shadow-[0_0_28px_rgba(124,58,237,0.14)] dark:border-violet-300/12 dark:bg-white/5 dark:text-violet-100 dark:shadow-[0_0_32px_rgba(124,58,237,0.24)]">
              <Trophy className="h-8 w-8" strokeWidth={1.9} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[14px] border border-violet-200 bg-white/55 p-3 dark:border-white/8 dark:bg-black/10">
              <p className="text-[11px] text-slate-600 dark:text-violet-100/55">Study Streak</p>
              <p className="mt-1 text-[13px] font-medium text-slate-950 dark:text-white">5 Days</p>
            </div>
            <div className="rounded-[14px] border border-violet-200 bg-white/55 p-3 dark:border-white/8 dark:bg-black/10">
              <p className="text-[11px] text-slate-600 dark:text-violet-100/55">Materials Downloaded</p>
              <p className="mt-1 text-[13px] font-medium text-slate-950 dark:text-white">23 Files</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-slate-600 dark:text-violet-100/70">Weekly Study Goal</span>
              <span className="font-semibold text-slate-950 dark:text-white">85%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-violet-200 dark:bg-white/10">
              <div className="h-full w-[85%] rounded-full bg-[linear-gradient(90deg,#8b5cf6,#60a5fa)]" />
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHeading title="Recent Courses" href="/courses" action="View All" />

        <div className="space-y-3">
          {recentCourses.map((course) => (
            <Link
              key={course.href}
              href={course.href}
              className="group flex items-center gap-3 rounded-[18px] border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-3.5 shadow-[0_10px_24px_rgba(15,23,42,0.08)] dark:border-white/[0.06] dark:bg-[linear-gradient(180deg,#0d0b1b_0%,#0a0914_100%)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.24)]"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-[linear-gradient(135deg,#7c3aed_0%,#2563eb_100%)] text-white shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
                <Code2 className="h-7 w-7" strokeWidth={2.2} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="rounded-full bg-violet-500/12 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">
                    {course.code}
                  </span>
                  <span className="rounded-full bg-violet-500/12 px-2 py-1 text-[10px] font-medium text-violet-200">
                    {course.badge}
                  </span>
                </div>

                <h3 className="truncate text-[15px] font-semibold text-slate-950 dark:text-white">
                  {course.title}
                </h3>
                <p className="mt-1 text-[12px] text-slate-500 dark:text-zinc-400">{course.lecturer}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="Latest Updates" href="/updates" action="View All" />

        <div className="space-y-3">
          {updates.map((item) => (
            <Link
              key={`${item.tag}-${item.title}`}
              href={item.href}
              className="block rounded-[18px] border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-3.5 shadow-[0_10px_24px_rgba(15,23,42,0.08)] dark:border-white/[0.06] dark:bg-[linear-gradient(180deg,#0d0b1b_0%,#0a0914_100%)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.24)]"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-violet-500/12 text-violet-300">
                  <Bell className="h-5 w-5" strokeWidth={2.1} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-violet-500/12 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">
                      {item.tag}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-zinc-500">{item.time}</span>
                  </div>

                  <h3 className="mt-2 text-[15px] font-semibold leading-5 text-slate-950 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-5 text-slate-500 dark:text-zinc-400">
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

        <div className="grid grid-cols-3 gap-3">
          {articles.map((article) => (
            <Link
              key={article.href}
              href={article.href}
              className="group overflow-hidden rounded-[18px] border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] shadow-[0_10px_24px_rgba(15,23,42,0.08)] dark:border-white/[0.06] dark:bg-[linear-gradient(180deg,#0d0b1b_0%,#0a0914_100%)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.24)]"
            >
              <div className={`h-[106px] ${article.image} p-2.5`}>
                <div className="flex h-full items-start">
                  <span className="rounded-full bg-white/85 px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.18em] text-violet-700 dark:bg-[#180d30]/90 dark:text-violet-200">
                    {article.tag}
                  </span>
                </div>
              </div>

              <div className="space-y-2 p-2.5">
                <h3 className="line-clamp-3 text-[13px] font-semibold leading-4 text-slate-950 transition group-hover:text-violet-700 dark:text-white dark:group-hover:text-violet-200">
                  {article.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">{article.meta}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
