export function StudentCourseStatChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-[8px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px]">
      <span className="font-medium text-slate-900">{value}</span>
      <span className="text-slate-400">{label}</span>
    </div>
  );
}
