import { X } from "lucide-react";

export function StudentCourseFilterChip({
  label,
  active = false,
  withClose = false,
}: {
  label: string;
  active?: boolean;
  withClose?: boolean;
}) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition ${
        active
          ? "border-indigo-200 bg-indigo-50 text-indigo-700"
          : "border-slate-200 bg-white text-slate-500"
      }`}
    >
      {label}
      {withClose ? <X className="h-3 w-3" strokeWidth={2.5} /> : null}
    </button>
  );
}
