"use client";

import { useState } from "react";
import {
  AlignLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { DAYS_FULL, DAYS_SHORT, HOURS } from "./student-timetable-planner-data";
import { StepBadge } from "./student-timetable-planner-hero";
import { Activity, ViewMode } from "./student-timetable-planner-types";
import { addDays, colorMeta, fmtDate } from "./student-timetable-planner-utils";

// ── Weekly grid ───────────────────────────────────────────────────────────────
function WeeklyGrid({
  activities,
  weekStart,
}: {
  activities: Activity[];
  weekStart: Date;
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <div className="min-w-[540px]">
        {/* Day headers */}
        <div className="mb-2 grid grid-cols-[48px_repeat(7,1fr)]">
          <div />
          {DAYS_SHORT.map((day, index) => {
            const date = addDays(weekStart, index);
            const isToday =
              date.toDateString() === new Date().toDateString();
            return (
              <div key={day} className="text-center">
                <p className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
                  {day}
                </p>
                <p
                  className={`mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold ${
                    isToday
                      ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {date.getDate()}
                </p>
              </div>
            );
          })}
        </div>

        {/* Hour rows */}
        <div className="overflow-hidden rounded-[12px] border border-slate-200/80 dark:border-white/[0.06]">
          {HOURS.map((hour, hourIndex) => (
            <div
              key={hour}
              className={`grid grid-cols-[48px_repeat(7,1fr)] border-b border-slate-100 last:border-b-0 dark:border-white/[0.04] ${
                hourIndex % 2 === 0
                  ? "bg-white dark:bg-white/[0.02]"
                  : "bg-slate-50/60 dark:bg-white/[0.01]"
              }`}
            >
              {/* Hour label */}
              <div className="flex items-center justify-end py-2 pr-3">
                <span className="text-[10px] font-medium text-slate-400 dark:text-slate-600">
                  {hour}
                </span>
              </div>

              {/* Day cells */}
              {DAYS_SHORT.map((day) => {
                const activity = activities.find(
                  (item) =>
                    item.days.includes(day) &&
                    item.startTime <= hour &&
                    item.endTime > hour,
                );
                const isStart = activity?.startTime === hour;

                return (
                  <div
                    key={`${day}-${hour}`}
                    className="relative min-h-[30px] border-l border-slate-100 dark:border-white/[0.04]"
                  >
                    {activity && isStart ? (
                      <div
                        className="absolute inset-x-0.5 top-0.5 z-10 rounded-[5px] px-1.5 py-1"
                        style={{ background: activity.color, opacity: 0.9 }}
                      >
                        <p className="line-clamp-2 text-[9.5px] font-bold leading-tight text-white">
                          {activity.name.split(" ").slice(0, 2).join(" ")}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Daily view ────────────────────────────────────────────────────────────────
function DailyView({
  activities,
  weekStart,
}: {
  activities: Activity[];
  weekStart: Date;
}) {
  const [dayIndex, setDayIndex] = useState(0);
  const day = DAYS_SHORT[dayIndex];
  const date = addDays(weekStart, dayIndex);
  const dayActivities = activities.filter((a) => a.days.includes(day));

  return (
    <div>
      {/* Day nav */}
      <div className="mb-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setDayIndex((i) => Math.max(0, i - 1))}
          disabled={dayIndex === 0}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-400 transition hover:border-slate-300 hover:text-slate-700 disabled:opacity-30 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-600 dark:hover:border-white/[0.12]"
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
        </button>

        <div className="text-center">
          <p className="text-[13.5px] font-black text-slate-900 dark:text-white">
            {DAYS_FULL[dayIndex]}
          </p>
          <p className="text-[11.5px] font-medium text-slate-400 dark:text-slate-600">
            {fmtDate(date)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDayIndex((i) => Math.min(6, i + 1))}
          disabled={dayIndex === 6}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-400 transition hover:border-slate-300 hover:text-slate-700 disabled:opacity-30 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-600 dark:hover:border-white/[0.12]"
        >
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
        </button>
      </div>

      {/* Activity list */}
      {dayActivities.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-slate-200/80 bg-slate-50 py-10 text-center dark:border-white/[0.06] dark:bg-white/[0.02]">
          <p className="text-[12.5px] font-medium text-slate-400 dark:text-slate-600">
            No activities for {DAYS_FULL[dayIndex]}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {dayActivities.map((activity) => {
            const colors = colorMeta(activity.color);
            return (
              <div
                key={activity.id}
                className="flex items-center gap-3 rounded-[10px] border border-slate-200/80 bg-[#f5f5f5] px-3.5 py-3 transition hover:bg-white dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
              >
                <div
                  className="h-8 w-[3px] shrink-0 rounded-full"
                  style={{ background: activity.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-slate-900 dark:text-white">
                    {activity.name}
                  </p>
                  <p className={`mt-0.5 text-[11.5px] font-medium ${colors.text}`}>
                    {activity.startTime} – {activity.endTime}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Calendar section ──────────────────────────────────────────────────────────
export function StudentTimetablePlannerCalendar({
  activities,
  viewMode,
  weekStart,
  weekEnd,
  onViewModeChange,
  onPreviousWeek,
  onNextWeek,
}: {
  activities: Activity[];
  viewMode: ViewMode;
  weekStart: Date;
  weekEnd: Date;
  onViewModeChange: (mode: ViewMode) => void;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
}) {
  return (
    <section className="overflow-hidden rounded-[18px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
      {/* Section header */}
      <div className="flex items-center gap-2.5 border-b border-slate-200/80 px-4 py-3.5 dark:border-white/[0.06]">
        <StepBadge n={3} />
        <h2 className="text-[13px] font-black text-slate-900 dark:text-white">
          Choose view
        </h2>
      </div>

      <div className="p-4">
        {/* View toggle */}
        <div className="mb-4 grid grid-cols-2 rounded-[10px] border border-slate-200/80 bg-slate-50 p-1 dark:border-white/[0.06] dark:bg-white/[0.04]">
          {(["weekly", "daily"] as ViewMode[]).map((mode) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onViewModeChange(mode)}
                className={`flex items-center justify-center gap-2 rounded-[7px] py-2.5 text-[12.5px] font-bold transition-all duration-150 ${
                  active
                    ? "bg-slate-950 text-white shadow-[0_2px_6px_rgba(15,23,42,0.16)] dark:bg-white dark:text-slate-950"
                    : "text-slate-400 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
                }`}
              >
                {mode === "weekly" ? (
                  <CalendarDays className="h-3.5 w-3.5" strokeWidth={active ? 2.8 : 2.2} />
                ) : (
                  <AlignLeft className="h-3.5 w-3.5" strokeWidth={active ? 2.8 : 2.2} />
                )}
                {mode === "weekly" ? "Weekly" : "Daily"}
              </button>
            );
          })}
        </div>

        {/* Week navigation (weekly mode only) */}
        {viewMode === "weekly" ? (
          <div className="mb-3.5 flex items-center justify-between">
            <button
              type="button"
              onClick={onPreviousWeek}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-400 transition hover:border-slate-300 hover:text-slate-700 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-600 dark:hover:border-white/[0.12]"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>

            <p className="text-[12.5px] font-bold text-slate-700 dark:text-slate-300">
              {fmtDate(weekStart)} – {fmtDate(weekEnd)}
            </p>

            <button
              type="button"
              onClick={onNextWeek}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-400 transition hover:border-slate-300 hover:text-slate-700 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-600 dark:hover:border-white/[0.12]"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
          </div>
        ) : null}

        {/* View content */}
        {viewMode === "weekly" ? (
          <WeeklyGrid activities={activities} weekStart={weekStart} />
        ) : (
          <DailyView activities={activities} weekStart={weekStart} />
        )}
      </div>
    </section>
  );
}