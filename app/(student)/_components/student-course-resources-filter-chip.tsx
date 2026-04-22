export function StudentCourseResourcesFilterChip({
  label,
  count,
  active,
  onClick,
  withClose,
  onRemove,
}: {
  label: string;
  count?: number;
  active?: boolean;
  onClick?: () => void;
  withClose?: boolean;
  onRemove?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-2 rounded-[999px] border px-3 py-2 text-[12px] font-medium transition",
        active
          ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
          : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]",
      ].join(" ")}
    >
      <span>{label}</span>
      {typeof count === "number" ? (
        <span
          className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
            active
              ? "bg-[var(--student-accent)]/12 text-[var(--student-accent)]"
              : "bg-[var(--student-surface-alt)] text-[var(--student-text-soft)]"
          }`}
        >
          {count}
        </span>
      ) : null}
      {withClose ? (
        <span
          onClick={(event) => {
            event.stopPropagation();
            onRemove?.();
          }}
          className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-black/5"
        >
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </span>
      ) : null}
    </button>
  );
}
