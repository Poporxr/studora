import Link from "next/link";
import { ArrowLeft, CalendarDays, ChevronRight, Share2 } from "lucide-react";

import { StudentCourseStatChip } from "./student-course-stat-chip";
import {
  studentCourseProgressStats,
  studentStatisticHighlights,
  studentStatisticMetrics,
  studentStudyStreak,
  studentToolUsageStats,
  studentWeeklyActivity,
} from "./student-profile-statistics-data";

function MetricCard({
  metric,
}: {
  metric: (typeof studentStatisticMetrics)[number];
}) {
  const Icon = metric.icon;

  return (
    <article className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3.5 shadow-[var(--student-shadow)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[20px] font-semibold leading-none text-[var(--student-text)]">
            {metric.value}
          </p>
          <p className="mt-1 text-[12px] font-medium text-[var(--student-text)]">
            {metric.label}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--student-text-muted)]">
            {metric.detail}
          </p>
        </div>
        <span
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ring-1 ${metric.tone}`}
        >
          <Icon className="h-4 w-4" strokeWidth={2} />
        </span>
      </div>
    </article>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
      <h2 className="text-[16px] font-semibold tracking-tight text-[var(--student-text)]">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function WeeklyActivityChart() {
  const maxHours = Math.max(...studentWeeklyActivity.map((item) => item.hours));

  return (
    <div className="space-y-3">
      {studentWeeklyActivity.map((item) => (
        <div key={item.day} className="grid grid-cols-[34px_minmax(0,1fr)_42px] items-center gap-3">
          <span className="text-[12px] font-medium text-[var(--student-text-muted)]">
            {item.day}
          </span>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--student-surface-alt)] ring-1 ring-[var(--student-border)]">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#8b5cf6_0%,#1d9bf0_60%,#38bdf8_100%)]"
              style={{ width: `${(item.hours / maxHours) * 100}%` }}
            />
          </div>
          <span className="text-right text-[12px] font-semibold text-[var(--student-text)]">
            {item.hours}h
          </span>
        </div>
      ))}
    </div>
  );
}

function CourseProgressList() {
  return (
    <div className="space-y-3">
      {studentCourseProgressStats.map((course) => (
        <article
          key={course.code}
          className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[var(--student-text)]">
                {course.code}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[12px] text-[var(--student-text-muted)]">
                {course.title}
              </p>
            </div>
            <span className="text-[12px] font-semibold text-[var(--student-accent)]">
              {course.progress}%
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--student-surface)] ring-1 ring-[var(--student-border)]">
            <div
              className="h-full rounded-full bg-[var(--student-accent)]"
              style={{ width: `${course.progress}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {course.resourcesOpened} resources
            </span>
            <span className="rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              {course.averageScore}% quiz avg
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}

export function StudentProfileStatistics() {
  const totalHours = studentWeeklyActivity
    .reduce((sum, item) => sum + item.hours, 0)
    .toFixed(1);
  const StreakIcon = studentStudyStreak.icon;

  return (
    <div className="space-y-5 pb-8 pt-1">
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/student/settings"
            aria-label="Back to profile"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>

          <button
            type="button"
            aria-label="Share statistics"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <div>
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            Profile Analytics
          </span>

          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            Study Statistics
          </h1>

          <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
            A focused view of your study activity, course progress, quiz
            performance, and tool usage across Studora.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <StudentCourseStatChip value={`${totalHours}h`} label="weekly study" />
            <StudentCourseStatChip
              value={studentStudyStreak.current}
              label="current streak"
            />
            <StudentCourseStatChip value="78%" label="quiz average" />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {studentStatisticMetrics.map((metric) => (
          <MetricCard key={metric.label} metric={metric} />
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <SectionCard title="Weekly activity">
          <WeeklyActivityChart />
        </SectionCard>

        <SectionCard title="Study streak">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              <StreakIcon className="h-5 w-5" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <p className="text-[22px] font-semibold text-[var(--student-text)]">
                {studentStudyStreak.current}
              </p>
              <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
                Best streak: {studentStudyStreak.best}. Last active:{" "}
                {studentStudyStreak.lastActive}.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-[16px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-3.5">
            <p className="text-[13px] font-medium text-[var(--student-text)]">
              Keep the streak alive
            </p>
            <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
              Complete one quiz or open one course material today.
            </p>
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Course progress">
          <CourseProgressList />
        </SectionCard>

        <SectionCard title="Tool usage">
          <div className="space-y-3">
            {studentToolUsageStats.map((tool) => (
              <div
                key={tool.label}
                className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3.5 py-3"
              >
                <div>
                  <p className="text-[13px] font-semibold text-[var(--student-text)]">
                    {tool.label}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--student-text-muted)]">
                    {tool.detail}
                  </p>
                </div>
                <span className="text-[18px] font-semibold text-[var(--student-text)]">
                  {tool.value}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </section>

      <SectionCard title="Highlights">
        <div className="space-y-3">
          {studentStatisticHighlights.map((highlight) => {
            const Icon = highlight.icon;

            return (
              <div
                key={highlight.label}
                className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3.5 py-3"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-surface)] text-[var(--student-accent)] ring-1 ring-[var(--student-border)]">
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-[var(--student-text-muted)]">
                    {highlight.label}
                  </p>
                  <p className="mt-0.5 text-[14px] font-semibold text-[var(--student-text)]">
                    {highlight.value}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-5 text-[var(--student-text-muted)]">
                    {highlight.detail}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-[var(--student-text-soft)]" />
              </div>
            );
          })}
        </div>
      </SectionCard>

      <Link
        href="/student/tools/quiz-generator"
        className="flex items-center justify-between gap-4 rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft),var(--student-surface))] px-4 py-3.5 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent)]"
      >
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={2} />
            Next step
          </p>
          <p className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
            Improve your weekly quiz average
          </p>
        </div>

        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
          <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
        </span>
      </Link>
    </div>
  );
}
