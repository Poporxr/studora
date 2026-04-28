import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Search, SlidersHorizontal } from "lucide-react";

import {
  DefaultImage,
  defaultImageIcons,
} from "../_components/default-image";
import {
  articles,
  quickActions,
  recentResources,
  todaySchedule,
  updates,
} from "../_components/student-dashboard-data";
import {
  StudentDashboardTimetableDesktop,
  StudentDashboardTimetableMobile,
} from "../_components/student-dashboard-timetable";
import { StudentNotificationsTrigger } from "../_components/student-notifications";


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
      <h2 className="text-[16px] font-semibold tracking-tight text-[var(--student-text)]">
        {title}
      </h2>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--student-accent)] transition hover:text-indigo-400"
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
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-transparent text-[var(--student-text-muted)]"
            iconClassName="h-[18px] w-[18px]"
            dotClassName="absolute right-[7px] top-[6px] h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_14px_rgba(99,102,241,0.55)]"
            srLabel="Open notifications"
          />
        </div>

        <div className="min-w-0 space-y-0.5">
          <p className="text-[13px] leading-none text-[var(--student-text-muted)]">Good evening,</p>
          <h1 className="truncate pt-1 text-[2rem] font-semibold leading-none tracking-tight text-[var(--student-text)]">
            Dominic
          </h1>
          <p className="max-w-[16rem] pt-1.5 text-[13px] leading-5 text-[var(--student-text-muted)]">
            Ready to learn something new today?
          </p>
        </div>

        <label className="group flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] transition focus-within:border-indigo-400">
          <Search className="h-[18px] w-[18px] text-[var(--student-text-soft)] transition group-focus-within:text-[var(--student-accent)]" />
          <input
            type="text"
            placeholder="Search resources, materials, tools..."
            className="w-full bg-transparent text-sm text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
          />
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]">
            <SlidersHorizontal className="h-[16px] w-[16px]" />
          </div>
        </label>
      </section>

      <section>
        <SectionHeading title="Quick Actions" href="/student/tools" action="View All" />

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.key}
                href={action.href}
                className="group relative overflow-hidden rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-3 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)] sm:rounded-[20px] sm:px-4 sm:py-4"
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent" />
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

                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)] sm:h-8 sm:w-8">
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>

                <div className="mt-3 space-y-0.5 sm:mt-4 sm:space-y-1">
                  <h3 className="text-[13px] font-semibold tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)] sm:text-[14px]">
                    {action.label}
                  </h3>
                  <p className="line-clamp-2 text-[10px] leading-4 text-[var(--student-text-muted)] sm:text-[12px] sm:leading-5">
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
          href="/student/courses"
          action="View All"
        />

        <div className="grid gap-3 md:grid-cols-2">
          {recentResources.map((resource) => (
            <Link
              key={resource.href}
              href={resource.href}
              className="group relative overflow-hidden rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)]"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent" />

              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {resource.code}
                </span>

                <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[10px] font-medium text-[var(--student-text-muted)]">
                  {resource.badge}
                </span>
              </div>

              <h3 className="mt-3 line-clamp-2 text-[16px] font-semibold leading-[1.45] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
                {resource.title}
              </h3>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--student-border)] pt-3">
                <div className="flex min-w-0 items-center gap-2.5 text-[12px] text-[var(--student-text-muted)]">
                  {resource.authorImageSrc ? (
                    <Image
                      src={resource.authorImageSrc}
                      alt={`${resource.author} profile image`}
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-[var(--student-border)]"
                    />
                  ) : (
                    <DefaultImage
                      alt={`${resource.author} profile image`}
                      variant="avatar"
                      tone="blue"
                      icon={defaultImageIcons.avatar}
                      className="h-7 w-7 shrink-0 rounded-full ring-1 ring-[var(--student-border)]"
                    />
                  )}
                  <span className="truncate font-medium">{resource.author}</span>
                </div>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="Latest Updates" href="/student/updates" action="View All" />

        <div className="grid gap-3 md:grid-cols-2">
          {updates.map((item) => (
            <Link
              key={`${item.tag}-${item.title}`}
              href={item.href}
              className="group relative overflow-hidden rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
                  {item.tag}
                </span>
                <span className="shrink-0 text-[11px] font-medium text-[var(--student-text-muted)]">
                  {item.time}
                </span>
              </div>

              <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-[1.45] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
                {item.title}
              </h3>

              <p className="mt-2 line-clamp-3 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                {item.body}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--student-border)] pt-3">
                <span className="text-[12px] font-medium text-[var(--student-text-muted)]">
                  Open update
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="Latest Articles" href="/student/blog" action="View Blog" />

        <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
          {articles.map((article) => (
            <Link
              key={article.href}
              href={article.href}
              className="group relative flex min-w-[260px] max-w-[260px] flex-col overflow-hidden rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)] sm:min-w-[300px] sm:max-w-[300px]"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent" />

              <div className="relative mb-4 h-[150px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)]">
                {article.imageSrc ? (
                  <Image
                    src={article.imageSrc}
                    alt={article.title}
                    fill
                    sizes="(max-width: 640px) 260px, 300px"
                    className="object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <DefaultImage
                    alt={article.title}
                    title={article.title}
                    subtitle={article.meta}
                    badge={article.tag}
                    tone={article.imageTone}
                    icon={defaultImageIcons.article}
                    className="h-full"
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {article.tag}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--student-text-soft)]">
                  Article
                </span>
              </div>

              <h3 className="mt-4 line-clamp-3 text-[16px] font-semibold leading-[1.5] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
                {article.title}
              </h3>

              <p className="mt-3 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                {article.meta}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--student-border)] pt-3">
                <span className="text-[12px] font-medium text-[var(--student-text-muted)]">
                  Read article
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]">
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
