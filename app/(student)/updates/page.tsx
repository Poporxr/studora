import Link from "next/link";
import { Bell, Search } from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { StudentNotificationsTrigger } from "../_components/student-notifications";

const updateFilters = ["All", "Announcements", "Events", "New Materials"];

const updateItems = [
  {
    id: "announcement-1",
    tag: "Announcement",
    title: "Mid-Semester Exam Timetable Released",
    body: "Check the updated timetable for 200 Level Computer Science students.",
    time: "2 hours ago",
    unread: true,
    tone: "announcement" as const,
  },
  {
    id: "material-1",
    tag: "New Material",
    title: "MAT 201 Past Questions Added",
    body: "10 new past questions with solutions are now available.",
    time: "Yesterday",
    unread: true,
    tone: "material" as const,
  },
  {
    id: "event-1",
    tag: "Event",
    title: "AI Study Workshop",
    body: "Learn how to study smarter with AI tools this Friday at 4:00 PM.",
    time: "Mar 28, 2024",
    unread: false,
    tone: "event" as const,
  },
  {
    id: "course-1",
    tag: "Course Update",
    title: "CSC 203 Lecture Notes Updated",
    body: "Week 5 notes and examples are now available in the course resource section.",
    time: "Mar 27, 2024",
    unread: false,
    tone: "course" as const,
  },
] as const;

const toneClasses = {
  announcement: {
    pill: "bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-[var(--student-accent-border)]",
    strip: "bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.2),transparent_60%)]",
  },
  material: {
    pill: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/15 dark:text-emerald-300",
    strip: "bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.2),transparent_60%)]",
  },
  event: {
    pill: "bg-amber-500/10 text-amber-600 ring-amber-500/15 dark:text-amber-300",
    strip: "bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.18),transparent_60%)]",
  },
  course: {
    pill: "bg-sky-500/10 text-sky-600 ring-sky-500/15 dark:text-sky-300",
    strip: "bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.18),transparent_60%)]",
  },
} as const;

export default function UpdatesPage() {
  return (
    <div className="space-y-7 pb-4 sm:space-y-8">
      <section className="space-y-5 pt-1 md:hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[2.25rem] font-semibold leading-none tracking-tight text-[var(--student-text)]">
              Updates
            </h1>
            <p className="pt-2 text-[15px] leading-6 text-[var(--student-text-muted)]">
              Stay informed. Never miss out.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <StudentNotificationsTrigger
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
              iconClassName="h-[18px] w-[18px]"
              dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-indigo-500"
              srLabel="Open notifications"
            />
            <button
              type="button"
              aria-label="Search updates"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {updateFilters.map((filter, index) => (
            <button
              key={filter}
              type="button"
              className={`shrink-0 rounded-full border px-4 py-2.5 text-[12px] font-semibold transition ${
                index === 0
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)]"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </section>

      <section className="hidden space-y-5 md:block">
        <div className="flex items-start justify-between gap-6 rounded-[28px] border border-[var(--student-border)] bg-[linear-gradient(180deg,var(--student-surface)_0%,var(--student-surface-muted)_100%)] p-6 shadow-[var(--student-shadow-lg)]">
          <div>
            <h1 className="text-[34px] font-semibold tracking-tight text-[var(--student-text)]">
              Updates
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-7 text-[var(--student-text-muted)]">
              Stay informed with new announcements, events, and fresh materials across your study space.
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {updateFilters.map((filter, index) => (
                <button
                  key={filter}
                  type="button"
                  className={`shrink-0 rounded-full border px-4 py-2.5 text-[12px] font-semibold transition ${
                    index === 0
                      ? "border-[var(--student-accent-border)] bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                      : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)]"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              aria-label="Search updates"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
            >
              <Search className="h-5 w-5" strokeWidth={2.2} />
            </button>

            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials="D"
              tone="violet"
              className="h-11 w-11 rounded-full border border-[var(--student-border)]"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              <Bell className="h-4.5 w-4.5" strokeWidth={2.1} />
            </span>
            <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
              Latest Updates
            </h2>
          </div>

          <button
            type="button"
            className="text-[13px] font-semibold text-[var(--student-accent)] transition hover:text-indigo-400"
          >
            Mark All Read
          </button>
        </div>

        <div className="space-y-3">
          {updateItems.map((item) => {
            const tone = toneClasses[item.tone];

            return (
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)]"
              >
                <div className={`pointer-events-none absolute left-0 top-0 h-full w-20 opacity-70 ${tone.strip}`} />

                <div className="relative flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex max-w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ring-1 ${tone.pill}`}
                      >
                        {item.tag}
                      </span>

                      <div className="flex items-center gap-2">
                        <span className="shrink-0 text-[11px] font-medium text-[var(--student-text-muted)]">
                          {item.time}
                        </span>
                        {item.unread ? (
                          <span className="h-2 w-2 rounded-full bg-[var(--student-accent)]" />
                        ) : null}
                      </div>
                    </div>

                    <h3 className="mt-3 text-[18px] font-semibold leading-[1.35] tracking-tight text-[var(--student-text)]">
                      {item.title}
                    </h3>

                    <p className="mt-2 max-w-[42rem] text-[14px] leading-7 text-[var(--student-text-muted)]">
                      {item.body}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-[26px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,rgba(79,70,229,0.12)_100%)] px-5 py-5 shadow-[0_16px_32px_rgba(79,70,229,0.1)]">
        <div className="flex items-center justify-between gap-5">
          <div className="min-w-0">
            <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
              Enable Notifications
            </h2>
            
            <p className="mt-1 text-[14px] leading-6 text-[var(--student-text-muted)]">
              Get important updates and never miss a deadline or new material.
            </p>

            <button
              type="button"
              className="mt-4 inline-flex rounded-full bg-[var(--student-accent)] px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
            >
              Turn On
            </button>
          </div>

          <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface)]/75 text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)] backdrop-blur md:flex">
            <Bell className="h-9 w-9" strokeWidth={1.9} />
          </div>
        </div>
      </section>
    </div>
  );
}
