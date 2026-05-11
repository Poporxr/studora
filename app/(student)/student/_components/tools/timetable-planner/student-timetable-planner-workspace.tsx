"use client";

import { useState } from "react";
import { CalendarDays, ChevronRight, Download } from "lucide-react";

import {
  HOURS_OPTIONS,
  SAMPLE_ACTIVITIES,
} from "./student-timetable-planner-data";
import {
  StudentTimetablePlannerHero,
  StepBadge,
} from "./student-timetable-planner-hero";
import { StudentTimetablePlannerModal } from "./student-timetable-planner-modal";
import { Activity, ViewMode } from "./student-timetable-planner-types";
import {
  addDays,
  getMondayDateString,
  parseDateInput,
} from "./student-timetable-planner-utils";
import { StudentTimetablePlannerActivitiesList } from "./student-timetable-planner-activities-list";
import { StudentTimetablePlannerCalendar } from "./student-timetable-planner-calendar";

export function StudentTimetablePlannerWorkspace() {
  const [activities, setActivities] = useState<Activity[]>(SAMPLE_ACTIVITIES);
  const [startDate, setStartDate] = useState(getMondayDateString);
  const [studyHours, setStudyHours] = useState("6 Hours");
  const [viewMode, setViewMode] = useState<ViewMode>("weekly");
  const [showModal, setShowModal] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);

  const weekStart = addDays(parseDateInput(startDate), weekOffset * 7);
  const weekEnd = addDays(weekStart, 6);

  function handleAddActivity(activity: Activity) {
    setActivities((currentActivities) => [...currentActivities, activity]);
  }

  function handleRemoveActivity(id: string) {
    setActivities((currentActivities) =>
      currentActivities.filter((activity) => activity.id !== id),
    );
  }

  return (
    <>
      {showModal ? (
        <StudentTimetablePlannerModal
          onAdd={handleAddActivity}
          onClose={() => setShowModal(false)}
        />
      ) : null}

      <div className="space-y-4 pb-1">
        <StudentTimetablePlannerHero />

        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="mb-4 flex items-center gap-2.5">
            <StepBadge n={1} />
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Set your week
            </h2>
          </div>

<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
  <div className="min-w-0 overflow-hidden rounded-[18px] border border-slate-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] sm:p-4 dark:border-[var(--student-border)] dark:bg-[linear-gradient(180deg,var(--student-surface-alt)_0%,var(--student-surface)_100%)] dark:shadow-none">
    <label className="mb-1.5 block truncate text-[9px] font-medium uppercase tracking-[0.06em] text-slate-500 sm:text-[10px]">
      Start date
    </label>
    <div className="relative min-w-0">
      <CalendarDays
        className="pointer-events-none absolute left-2.5 top-1/2 z-[1] h-3.5 w-3.5 -translate-y-1/2 text-slate-400 sm:left-3.5 sm:h-4 sm:w-4"
        strokeWidth={2}
      />
      <input
        type="date"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        style={{ minWidth: 0, width: "100%", WebkitAppearance: "none" }}
        className="block h-[42px] w-full min-w-0 max-w-full appearance-none rounded-[14px] border border-[#e2e8f0] bg-slate-50 py-2.5 pl-8 pr-7 text-[10px] tracking-[-0.03em] text-slate-800 outline-none transition-colors [color-scheme:light] focus:border-[var(--student-accent-border)] focus:bg-white [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-2 [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-calendar-picker-indicator]:h-3.5 [&::-webkit-calendar-picker-indicator]:w-3.5 [&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-datetime-edit]:p-0 [&::-webkit-datetime-edit]:text-left [&::-webkit-datetime-edit-fields-wrapper]:min-w-0 [&::-webkit-datetime-edit-fields-wrapper]:overflow-hidden [&::-webkit-datetime-edit-fields-wrapper]:whitespace-nowrap sm:h-[48px] sm:py-3 sm:pl-10 sm:pr-9 sm:text-[14px] sm:tracking-normal"
      />
    </div>
  </div>

  <div className="min-w-0 overflow-hidden rounded-[18px] border border-slate-200 bg-[linear-gradient(180deg,#eef2ff_0%,#ffffff_100%)] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:p-4 dark:border-[var(--student-border)] dark:bg-[linear-gradient(180deg,var(--student-surface-muted)_0%,var(--student-surface)_100%)] dark:shadow-none">
    <label className="mb-1.5 block truncate text-[9px] font-medium uppercase tracking-[0.06em] text-slate-500 sm:text-[10px]">
      Study hours per day
    </label>
    <div className="relative min-w-0">
      <select
        value={studyHours}
        onChange={(event) => setStudyHours(event.target.value)}
        className="block h-[42px] w-full min-w-0 appearance-none rounded-[14px] border border-[var(--student-accent-border)] bg-white/80 px-2.5 py-2.5 pr-7 text-[10px] font-medium text-slate-800 outline-none transition-colors focus:border-[var(--student-accent-border)] focus:bg-white sm:h-[48px] sm:px-4 sm:py-3 sm:pr-9 sm:text-[14px]"
      >
        {HOURS_OPTIONS.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <ChevronRight
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rotate-90 text-slate-400 sm:right-3 sm:h-4 sm:w-4"
        strokeWidth={2.5}
      />
    </div>
  </div>
</div>
        </section>

        <StudentTimetablePlannerActivitiesList
          activities={activities}
          onAddClick={() => setShowModal(true)}
          onRemove={handleRemoveActivity}
        />

        <StudentTimetablePlannerCalendar
          activities={activities}
          viewMode={viewMode}
          weekStart={weekStart}
          weekEnd={weekEnd}
          onViewModeChange={setViewMode}
          onPreviousWeek={() => setWeekOffset((currentOffset) => currentOffset - 1)}
          onNextWeek={() => setWeekOffset((currentOffset) => currentOffset + 1)}
        />

        <button
          type="button"
          className="flex w-full items-center justify-center gap-2.5 rounded-[18px] bg-[var(--student-accent)] py-4 text-[15px] font-semibold text-white shadow-[0_12px_28px_rgba(29,155,240,0.28)] transition-colors hover:bg-[var(--student-accent-strong)]"
        >
          <Download className="h-5 w-5" strokeWidth={2} />
          Save Timetable
        </button>
      </div>
    </>
  );
}
