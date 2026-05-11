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

function WeeklyGrid({
  activities,
  weekStart,
}: {
  activities: Activity[];
  weekStart: Date;
}) {
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <div className="min-w-[520px]">
        <div className="mb-1 grid grid-cols-[52px_repeat(7,1fr)] gap-px">
          <div />
          {DAYS_SHORT.map((day, index) => {
            const date = addDays(weekStart, index);

            return (
              <div key={day} className="text-center">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400">
                  {day}
                </p>
                <p className="mt-0.5 text-[12px] font-semibold text-slate-600">
                  {date.getDate()}
                </p>
              </div>
            );
          })}
        </div>

        <div className="overflow-hidden rounded-[16px] border border-[#e2e8f0] dark:border-[var(--student-border)]">
          {HOURS.map((hour, hourIndex) => (
            <div
              key={hour}
              className={`grid grid-cols-[52px_repeat(7,1fr)] gap-px ${
                hourIndex % 2 === 0
                  ? "bg-slate-50 dark:bg-[var(--student-surface-alt)]"
                  : "bg-white dark:bg-[var(--student-surface)]"
              }`}
            >
              <div className="flex items-center justify-end py-2 pr-3">
                <span className="text-[11px] font-medium text-slate-400">{hour}</span>
              </div>

              {DAYS_SHORT.map((day) => {
                const activity = activities.find(
                  (item) =>
                    item.days.includes(day) &&
                    item.startTime <= hour &&
                    item.endTime > hour,
                );
                const isStart = activity?.startTime === hour;

                return (
                  <div key={`${day}-${hour}`} className="relative min-h-[32px]">
                    {activity && isStart ? (
                      <div
                        className="absolute inset-x-0.5 top-0.5 z-10 rounded-[6px] px-1.5 py-1"
                        style={{ background: activity.color, opacity: 0.92 }}
                      >
                        <p className="line-clamp-2 text-[10px] font-semibold leading-tight text-white">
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
  const dayActivities = activities.filter((activity) => activity.days.includes(day));

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setDayIndex((currentIndex) => Math.max(0, currentIndex - 1))}
          disabled={dayIndex === 0}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-400 transition-colors hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] disabled:opacity-30"
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
        </button>

        <div className="text-center">
          <p className="text-[14px] font-semibold text-slate-900">{DAYS_FULL[dayIndex]}</p>
          <p className="text-[12px] text-slate-400">{fmtDate(date)}</p>
        </div>

        <button
          type="button"
          onClick={() => setDayIndex((currentIndex) => Math.min(6, currentIndex + 1))}
          disabled={dayIndex === 6}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-400 transition-colors hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] disabled:opacity-30"
        >
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
        </button>
      </div>

      {dayActivities.length === 0 ? (
        <div className="rounded-[14px] border border-[#e2e8f0] bg-slate-50 py-10 text-center">
          <p className="text-[13px] text-slate-400">No activities for {DAYS_FULL[dayIndex]}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {dayActivities.map((activity) => {
            const colors = colorMeta(activity.color);

            return (
              <div
                key={activity.id}
                className={`flex items-center gap-3 rounded-[12px] border border-transparent px-4 py-3 ${colors.bg}`}
              >
                <div
                  className="h-8 w-1 shrink-0 rounded-full"
                  style={{ background: activity.color }}
                />

                <div className="min-w-0 flex-1">
                  <p className={`text-[13px] font-semibold ${colors.text}`}>
                    {activity.name}
                  </p>
                  <p className="mt-0.5 text-[12px] text-slate-400">
                    {activity.startTime} - {activity.endTime}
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
    <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)] dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:shadow-none">
      <div className="mb-4 flex items-center gap-2.5">
        <StepBadge n={3} />
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
          Choose view
        </h2>
      </div>

      <div className="mb-4 grid grid-cols-2 rounded-[14px] border border-[#e2e8f0] bg-slate-50 p-1 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-muted)]">
        {(["weekly", "daily"] as ViewMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onViewModeChange(mode)}
            className={`flex items-center justify-center gap-2 rounded-[10px] py-2.5 text-[13px] font-semibold transition-all ${
              viewMode === mode
                ? "bg-[var(--student-accent)] text-white shadow-[0_4px_12px_rgba(29,155,240,0.22)]"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {mode === "weekly" ? (
              <CalendarDays className="h-3.5 w-3.5" strokeWidth={2} />
            ) : (
              <AlignLeft className="h-3.5 w-3.5" strokeWidth={2} />
            )}
            {mode === "weekly" ? "Weekly View" : "Daily View"}
          </button>
        ))}
      </div>

      {viewMode === "weekly" ? (
        <div className="mb-3.5 flex items-center justify-between">
          <button
            type="button"
            onClick={onPreviousWeek}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-400 transition-colors hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
          </button>

          <p className="text-[13px] font-semibold text-slate-700">
            {fmtDate(weekStart)} - {fmtDate(weekEnd)}
          </p>

          <button
            type="button"
            onClick={onNextWeek}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-400 transition-colors hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
          </button>
        </div>
      ) : null}

      {viewMode === "weekly" ? (
        <WeeklyGrid activities={activities} weekStart={weekStart} />
      ) : (
        <DailyView activities={activities} weekStart={weekStart} />
      )}
    </section>
  );
}
