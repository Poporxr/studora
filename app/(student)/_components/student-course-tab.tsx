export function StudentCourseTab({
  label,
  active = false,
}: {
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      className={`relative pb-2.5 text-[13px] font-medium transition ${
        active ? "text-indigo-600" : "text-slate-500"
      }`}
    >
      {label}
      {active ? (
        <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-indigo-600" />
      ) : null}
    </button>
  );
}
