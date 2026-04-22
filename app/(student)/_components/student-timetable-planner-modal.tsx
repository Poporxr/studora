"use client";

import { useState } from "react";

import { ACTIVITY_COLORS, DAYS_SHORT } from "./student-timetable-planner-data";
import { Activity } from "./student-timetable-planner-types";
import { uid } from "./student-timetable-planner-utils";

export function StudentTimetablePlannerModal({
  onAdd,
  onClose,
}: {
  onAdd: (activity: Activity) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [days, setDays] = useState<string[]>([]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("09:00");
  const [color, setColor] = useState(ACTIVITY_COLORS[0].value);

  const isValid = name.trim().length > 0 && days.length > 0;

  function toggleDay(day: string) {
    setDays((currentDays) =>
      currentDays.includes(day)
        ? currentDays.filter((item) => item !== day)
        : [...currentDays, day],
    );
  }

  function handleAdd() {
    onAdd({
      id: uid(),
      name: name.trim(),
      days,
      startTime,
      endTime,
      color,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/30">
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_24px_48px_rgba(15,23,42,0.14)]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[16px] font-semibold text-slate-900">Add activity</h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] text-slate-400 transition-colors hover:text-slate-600"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
              Activity name
            </label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Mathematics Study"
              className="w-full rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-3.5 py-2.5 text-[14px] text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
              Days
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DAYS_SHORT.map((day) => {
                const isSelected = days.includes(day);

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-[0_4px_10px_rgba(79,70,229,0.22)]"
                        : "border border-[#e2e8f0] bg-slate-50 text-slate-600"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                Start time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className="w-full min-w-0 rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-3 py-2.5 text-[13px] text-slate-800 outline-none transition-colors focus:border-indigo-400 focus:bg-white sm:px-3.5 sm:text-[14px]"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
                End time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                className="w-full min-w-0 rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-3 py-2.5 text-[13px] text-slate-800 outline-none transition-colors focus:border-indigo-400 focus:bg-white sm:px-3.5 sm:text-[14px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[12px] font-medium uppercase tracking-[0.06em] text-slate-500">
              Color
            </label>
            <div className="flex gap-2">
              {ACTIVITY_COLORS.map((activityColor) => (
                <button
                  key={activityColor.value}
                  type="button"
                  onClick={() => setColor(activityColor.value)}
                  aria-label={`Select ${activityColor.label}`}
                  className="h-7 w-7 rounded-full transition-transform hover:scale-110"
                  style={{
                    background: activityColor.value,
                    boxShadow:
                      color === activityColor.value
                        ? `0 0 0 2px white, 0 0 0 4px ${activityColor.value}`
                        : "none",
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-[14px] border border-[#e2e8f0] bg-slate-50 py-2.5 text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!isValid}
            onClick={handleAdd}
            className="flex-1 rounded-[14px] bg-indigo-600 py-2.5 text-[14px] font-semibold text-white shadow-[0_8px_18px_rgba(79,70,229,0.22)] transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add activity
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
