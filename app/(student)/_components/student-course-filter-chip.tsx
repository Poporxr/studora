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
          ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
          : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)]"
      }`}
    >
      {label}
      {withClose ? <X className="h-3 w-3" strokeWidth={2.5} /> : null}
    </button>
  );
}
