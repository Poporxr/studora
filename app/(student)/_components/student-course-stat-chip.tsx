export function StudentCourseStatChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-1.5 text-[12px]">
      <span className="font-medium text-[var(--student-text)]">{value}</span>
      <span className="text-[var(--student-text-soft)]">{label}</span>
    </div>
  );
}
