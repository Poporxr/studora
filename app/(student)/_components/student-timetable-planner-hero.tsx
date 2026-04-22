import { CalendarDays, LayoutGrid } from "lucide-react";

export function FreeBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-700 ring-1 ring-emerald-200">
      Free Tool
    </span>
  );
}

export function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(79,70,229,0.3)]">
      {n}
    </span>
  );
}

export function StudentTimetablePlannerHero() {
  return (
    <section className="relative overflow-hidden rounded-[22px] border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] p-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)] sm:rounded-[24px] sm:p-5 lg:p-6">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-10 top-0 h-24 w-24 rounded-full bg-blue-100/70 blur-3xl" />
        <div className="absolute -left-10 bottom-0 h-24 w-24 rounded-full bg-indigo-100/60 blur-3xl" />
      </div>

      <div className="relative flex flex-col gap-4">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] border border-blue-100 bg-[linear-gradient(180deg,#dbeafe_0%,#93c5fd_100%)] shadow-[0_10px_20px_rgba(59,130,246,0.14)] sm:h-16 sm:w-16 sm:rounded-[20px] lg:h-[72px] lg:w-[72px]">
            <CalendarDays className="h-6 w-6 text-blue-600 sm:h-7 sm:w-7 lg:h-8 lg:w-8" strokeWidth={1.8} />
          </div>

          <div className="min-w-0 flex-1">
            <FreeBadge />

            <h1 className="mt-2 text-[18px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[20px] lg:text-[22px]">
              Timetable Planner
            </h1>

            <p className="mt-1.5 max-w-[34rem] text-[13px] leading-5 text-slate-500 sm:text-[14px] sm:leading-6">
              Plan your week, stay organised, and keep your study schedule under control.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] border border-indigo-200/80 bg-white px-4 py-3 text-[13px] font-semibold text-indigo-600 shadow-[0_6px_18px_rgba(99,102,241,0.08)] transition hover:bg-indigo-50 sm:w-auto sm:self-start sm:rounded-full sm:px-4 sm:py-2.5"
        >
          <LayoutGrid className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
          Templates
        </button>
      </div>
    </section>
  );
}
