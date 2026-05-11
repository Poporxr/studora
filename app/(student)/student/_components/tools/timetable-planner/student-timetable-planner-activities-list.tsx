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
    <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)] dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:shadow-none">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <StepBadge n={2} />
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Add your activities
          </h2>
        </div>

        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--student-accent)] transition-colors hover:text-[var(--student-accent)]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
          Add activity
        </button>
      </div>

      {activities.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#e2e8f0] bg-slate-50 py-10 text-center dark:border-[var(--student-border)] dark:bg-[var(--student-surface-alt)]">
          <p className="text-[13px] text-slate-400">No activities yet. Add one above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {activities.map((activity) => {
            const colors = colorMeta(activity.color);

            return (
              <div
                key={activity.id}
                className="flex items-center gap-3 rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-3 transition-colors hover:border-slate-300 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-alt)] dark:hover:border-[var(--student-border-strong)]"
              >
                <GripVertical className="h-4 w-4 shrink-0 text-slate-300" strokeWidth={2} />
                <div
                  className="h-9 w-1 shrink-0 rounded-full"
                  style={{ background: activity.color }}
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-slate-900">
                    {activity.name}
                  </p>
                  <p className={`mt-0.5 text-[12px] ${colors.text}`}>
                    {activity.days.join(", ")} · {activity.startTime} - {activity.endTime}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemove(activity.id)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-red-100 bg-red-50 text-red-400 transition-colors hover:bg-red-100 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
