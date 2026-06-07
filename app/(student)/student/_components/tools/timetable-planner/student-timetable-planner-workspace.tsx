"use client";

import { useState } from "react";
import { CalendarDays, ChevronDown, Download } from "lucide-react";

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
    setActivities((current) => [...current, activity]);
  }

  function handleRemoveActivity(id: string) {
    setActivities((current) => current.filter((a) => a.id !== id));
  }

  return (
    <>
      {showModal ? (
        <StudentTimetablePlannerModal
          onAdd={handleAddActivity}
          onClose={() => setShowModal(false)}
        />
      ) : null}

      <div className="space-y-3.5 pb-1">
        <StudentTimetablePlannerHero />

        {/* Step 1 — Set your week */}
        <section className="overflow-hidden rounded-[18px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
          <div className="flex items-center gap-2.5 border-b border-slate-200/80 px-4 py-3.5 dark:border-white/[0.06]">
            <StepBadge n={1} />
            <h2 className="text-[13px] font-black text-slate-900 dark:text-white">
              Set your week
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 p-4">
            {/* Start date */}
            <div>
              <label className="mb-1.5 block text-[10.5px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
                Start date
              </label>
              <div className="relative">
                <CalendarDays
                  className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-600"
                  strokeWidth={2}
                />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{ minWidth: 0, width: "100%", WebkitAppearance: "none" }}
                  className="block h-10 w-full min-w-0 appearance-none rounded-[10px] border border-slate-200/80 bg-[#f5f5f5] pl-9 pr-3 text-[12.5px] font-semibold text-slate-800 outline-none transition [color-scheme:light] focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-white dark:focus:border-white/20 dark:focus:bg-white/[0.07] [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-2.5 [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-calendar-picker-indicator]:h-3.5 [&::-webkit-calendar-picker-indicator]:w-3.5 [&::-webkit-datetime-edit]:p-0 [&::-webkit-datetime-edit-fields-wrapper]:min-w-0 [&::-webkit-datetime-edit-fields-wrapper]:overflow-hidden sm:text-[13px]"
                />
              </div>
            </div>

            {/* Study hours */}
            <div>
              <label className="mb-1.5 block text-[10.5px] font-black uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
                Study hours / day
              </label>
              <div className="relative">
                <select
                  value={studyHours}
                  onChange={(e) => setStudyHours(e.target.value)}
                  className="block h-10 w-full appearance-none rounded-[10px] border border-slate-200/80 bg-[#f5f5f5] px-3 pr-8 text-[12.5px] font-semibold text-slate-800 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-200 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-white dark:focus:border-white/20 dark:focus:bg-white/[0.07] sm:text-[13px]"
                >
                  {HOURS_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-600"
                  strokeWidth={2.2}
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
          onPreviousWeek={() => setWeekOffset((o) => o - 1)}
          onNextWeek={() => setWeekOffset((o) => o + 1)}
        />

        {/* Save button */}
        <button
          type="button"
          className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-slate-950 py-3.5 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
        >
          <Download className="h-4 w-4" strokeWidth={2.5} />
          Save Timetable
        </button>
      </div>
    </>
  );
}