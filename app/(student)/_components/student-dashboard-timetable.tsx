import Link from "next/link";
import { CalendarDays, Clock3 } from "lucide-react";

export type StudentDashboardSchedule = {
  dayLabel: string;
  summary: string;
  next: {
    title: string;
    courseCode: string;
    time: string;
    status: string;
    venue: string;
  };
  remainingCount: number;
  items: Array<{
    title: string;
    time: string;
    meta: string;
  }>;
};

type StudentDashboardTimetableProps = {
  schedule: StudentDashboardSchedule;
};

export function StudentDashboardTimetableMobile({
  schedule,
}: StudentDashboardTimetableProps) {
  return (
    <section className="md:hidden">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white">
          Today&apos;s Timetable
        </h2>
        <Link
          href="/tools/timetable-planner"
          className="text-[12px] font-semibold text-violet-700 transition hover:text-violet-800 dark:text-[#8b3dff] dark:hover:text-violet-200"
        >
          Open Timetable
        </Link>
      </div>

      <div className="overflow-hidden rounded-[20px] border border-violet-500/10 bg-[linear-gradient(180deg,#0f0b1d_0%,#0b0916_100%)] p-4 shadow-[0_14px_36px_rgba(0,0,0,0.3)]">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-violet-500/12 text-violet-200 ring-1 ring-violet-400/10">
            <CalendarDays className="h-5 w-5" strokeWidth={2.1} />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-200/70">
              {schedule.dayLabel}
            </p>
            <p className="mt-1 text-[12px] leading-5 text-zinc-400">
              {schedule.summary}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-[18px] border border-violet-500/10 bg-white/[0.03] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200/70">
                Up Next
              </p>
              <h3 className="mt-1.5 text-[16px] font-semibold tracking-tight text-white">
                {schedule.next.title}
              </h3>
            </div>

            <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-500/12 px-2 py-1 text-[9px] font-medium text-emerald-200">
              {schedule.next.status}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-violet-500/14 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-violet-200">
              {schedule.next.courseCode}
            </span>
            <span className="text-[11px] text-zinc-400">{schedule.next.venue}</span>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-[14px] bg-black/10 px-3 py-3">
            <Clock3 className="h-4 w-4 shrink-0 text-violet-300" strokeWidth={2.1} />
            <span className="text-[11px] font-medium text-zinc-100">
              {schedule.next.time}
            </span>
          </div>
        </div>

        <div className="mt-3 rounded-[18px] border border-violet-500/10 bg-white/[0.03] p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-[13px] font-semibold text-white">Later Today</h3>
            <span className="text-[10px] text-zinc-500">
              {schedule.remainingCount} more items
            </span>
          </div>

          <div className="space-y-2.5">
            {schedule.items.map((item) => (
              <div
                key={`${item.title}-${item.time}`}
                className="rounded-[14px] bg-black/10 px-3 py-3"
              >
                <p className="truncate text-[12px] font-medium text-zinc-100">
                  {item.title}
                </p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="truncate text-[10px] text-zinc-500">{item.meta}</p>
                  <span className="shrink-0 text-[10px] font-medium text-violet-200">
                    {item.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function StudentDashboardTimetableDesktop({
  schedule,
}: StudentDashboardTimetableProps) {
  return (
    <section className="hidden md:block">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="text-[16px] font-semibold tracking-tight text-slate-900 dark:text-white">
          Today&apos;s Timetable
        </h2>
        <Link
          href="/tools/timetable-planner"
          className="text-[13px] font-semibold text-violet-700 transition hover:text-violet-800 dark:text-[#8b3dff] dark:hover:text-violet-200"
        >
          Open Timetable
        </Link>
      </div>

      <div className="rounded-[20px] border border-violet-500/10 bg-[linear-gradient(180deg,#0f0b1d_0%,#0b0916_100%)] p-4 shadow-[0_14px_36px_rgba(0,0,0,0.3)] sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-violet-500/12 text-violet-200 ring-1 ring-violet-400/10">
                <CalendarDays className="h-5 w-5" strokeWidth={2.1} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[17px] font-semibold tracking-tight text-white sm:text-[18px]">
                  {schedule.dayLabel}
                </h2>
                <p className="mt-0.5 text-[12px] text-zinc-400">
                  {schedule.summary}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.9fr)]">
          <div className="rounded-[18px] border border-violet-500/10 bg-white/[0.03] p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-200/70">
                  Up Next
                </p>
                <h3 className="mt-2 text-[18px] font-semibold tracking-tight text-white">
                  {schedule.next.title}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-violet-500/14 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-200">
                    {schedule.next.courseCode}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-emerald-500/12 px-2.5 py-1 text-[10px] font-medium text-emerald-200">
                    {schedule.next.status}
                  </span>
                </div>
              </div>

              <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-[16px] bg-[linear-gradient(180deg,#7c3aed,#5b21b6)] text-white shadow-[0_14px_28px_rgba(91,33,182,0.28)] sm:flex">
                <Clock3 className="h-5 w-5" strokeWidth={2.1} />
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-[14px] bg-black/10 px-3 py-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Time
                </p>
                <p className="mt-1 text-[13px] font-medium text-zinc-100">
                  {schedule.next.time}
                </p>
              </div>

              <div className="rounded-[14px] bg-black/10 px-3 py-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  Venue
                </p>
                <p className="mt-1 text-[13px] font-medium text-zinc-100">
                  {schedule.next.venue}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[18px] border border-violet-500/10 bg-white/[0.03] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-[14px] font-semibold text-white">
                Later Today
              </h3>
              <span className="text-[11px] text-zinc-500">
                {schedule.remainingCount} more items
              </span>
            </div>

            <div className="space-y-2.5">
              {schedule.items.map((item) => (
                <div
                  key={`${item.title}-${item.time}`}
                  className="rounded-[14px] bg-black/10 px-3 py-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-zinc-100">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {item.meta}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-violet-200">
                      {item.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
