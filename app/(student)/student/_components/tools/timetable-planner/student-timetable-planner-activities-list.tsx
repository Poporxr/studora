import { GripVertical, Plus, Trash2 } from "lucide-react";

import { Activity } from "./student-timetable-planner-types";
import { colorMeta } from "./student-timetable-planner-utils";
import { StepBadge } from "./student-timetable-planner-hero";

export function StudentTimetablePlannerActivitiesList({
  activities,
  onAddClick,
  onRemove,
}: {
  activities: Activity[];
  onAddClick: () => void;
  onRemove: (id: string) => void;
}) {
  return (
    <section className="overflow-hidden rounded-[18px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3.5 dark:border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <StepBadge n={2} />
          <h2 className="text-[13px] font-black text-slate-900 dark:text-white">
            Add your activities
          </h2>
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-[12px] font-bold text-slate-700 shadow-[0_1px_4px_rgba(15,23,42,0.05)] transition hover:border-slate-300 hover:text-slate-900 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-white/[0.12]"
        >
          <Plus className="h-3 w-3" strokeWidth={2.8} />
          Add
        </button>
      </div>

      {/* Body */}
      <div className="p-3">
        {activities.length === 0 ? (
          <div
            onClick={onAddClick}
            className="cursor-pointer rounded-[12px] border-2 border-dashed border-slate-200/80 py-10 text-center transition hover:border-slate-300 dark:border-white/[0.06] dark:hover:border-white/[0.12]"
          >
            <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 dark:bg-white/[0.06]">
              <Plus className="h-4 w-4 text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
            </div>
            <p className="text-[12.5px] font-semibold text-slate-400 dark:text-slate-600">
              No activities yet
            </p>
            <p className="mt-0.5 text-[11.5px] text-slate-300 dark:text-slate-700">
              Click to add your first one
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {activities.map((activity) => {
              const colors = colorMeta(activity.color);
              return (
                <div
                  key={activity.id}
                  className="group flex items-center gap-3 rounded-[10px] border border-slate-200/80 bg-[#f5f5f5] px-3 py-2.5 transition hover:border-slate-300 hover:bg-white dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                >
                  {/* Drag handle */}
                  <GripVertical
                    className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-300 transition group-hover:text-slate-400 dark:text-slate-700 dark:group-hover:text-slate-600"
                    strokeWidth={2}
                  />

                  {/* Color bar */}
                  <div
                    className="h-7 w-[3px] shrink-0 rounded-full"
                    style={{ background: activity.color }}
                  />

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-slate-900 dark:text-white">
                      {activity.name}
                    </p>
                    <p className={`mt-0.5 truncate text-[11.5px] font-medium ${colors.text}`}>
                      {activity.days.join(", ")} · {activity.startTime}–{activity.endTime}
                    </p>
                  </div>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => onRemove(activity.id)}
                    aria-label={`Remove ${activity.name}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-red-50 hover:text-red-500 dark:text-slate-700 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}