import Link from "next/link";
import { CalendarDays, ChevronRight, Clock3, MapPin } from "lucide-react";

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

function TimetableSectionHeading() {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-4">
      <h2 className="text-[16px] font-semibold tracking-tight text-slate-900">
        Today&apos;s Timetable
      </h2>
      <Link
        href="/tools/timetable-planner"
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-700 transition hover:text-indigo-800"
      >
        Open Timetable
        <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export function StudentDashboardTimetableMobile({
  schedule,
}: StudentDashboardTimetableProps) {
  return (
    <section className="md:hidden">
      <TimetableSectionHeading />

      <div className="relative overflow-hidden rounded-[22px] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">
                {schedule.dayLabel}
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-100">
                {schedule.next.status}
              </span>
            </div>

            <h3 className="mt-3 text-[17px] font-semibold leading-[1.35] tracking-tight text-slate-950">
              {schedule.next.title}
            </h3>

            <div className="mt-2">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700 ring-1 ring-indigo-100">
                {schedule.next.courseCode}
              </span>
            </div>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <CalendarDays className="h-4.5 w-4.5" strokeWidth={2.1} />
          </div>
        </div>

        <div className="mt-4 grid gap-2.5">
          <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-3.5 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white text-indigo-600 ring-1 ring-slate-200">
              <Clock3 className="h-4 w-4" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                Time
              </p>
              <p className="mt-0.5 text-[12.5px] font-medium text-slate-700">
                {schedule.next.time}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-3.5 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white text-indigo-600 ring-1 ring-slate-200">
              <MapPin className="h-4 w-4" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                Venue
              </p>
              <p className="mt-0.5 text-[12.5px] font-medium text-slate-700">
                {schedule.next.venue}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="text-[12px] text-slate-500">
            {schedule.remainingCount} more item
            {schedule.remainingCount === 1 ? "" : "s"} later today
          </p>
          <Link
            href="/tools/timetable-planner"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-700 transition hover:text-indigo-800"
          >
            View full day
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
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
      <TimetableSectionHeading />

      <div className="relative overflow-hidden rounded-[22px] border border-[#e2e8f0] bg-white px-5 py-5 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                <CalendarDays className="h-5 w-5" strokeWidth={2.1} />
              </span>

              <div className="min-w-0">
                <h3 className="text-[18px] font-semibold tracking-tight text-slate-950">
                  {schedule.dayLabel}
                </h3>
                <p className="mt-0.5 text-[12.5px] text-slate-500">
                  {schedule.summary}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.95fr)]">
          <div className="rounded-[20px] border border-[#e2e8f0] bg-slate-50 px-4 py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700 ring-1 ring-indigo-100">
                    {schedule.next.courseCode}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-100">
                    {schedule.next.status}
                  </span>
                </div>

                <h3 className="mt-3 text-[19px] font-semibold leading-[1.4] tracking-tight text-slate-950">
                  {schedule.next.title}
                </h3>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white text-indigo-600 ring-1 ring-slate-200">
                <Clock3 className="h-4.5 w-4.5" strokeWidth={2.1} />
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                  Time
                </p>
                <p className="mt-1 text-[13px] font-medium text-slate-700">
                  {schedule.next.time}
                </p>
              </div>

              <div className="rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                  Venue
                </p>
                <p className="mt-1 text-[13px] font-medium text-slate-700">
                  {schedule.next.venue}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[20px] border border-[#e2e8f0] bg-slate-50 px-4 py-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-[14px] font-semibold text-slate-900">
                Later Today
              </h3>
              <span className="text-[11px] text-slate-400">
                {schedule.remainingCount} more item
                {schedule.remainingCount === 1 ? "" : "s"}
              </span>
            </div>

            <div className="space-y-2.5">
              {schedule.items.map((item) => (
                <div
                  key={`${item.title}-${item.time}`}
                  className="rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3.5 transition hover:border-indigo-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-slate-800">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {item.meta}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-indigo-700">
                      {item.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <Link
                href="/tools/timetable-planner"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-700 transition hover:text-indigo-800"
              >
                Open full timetable
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}