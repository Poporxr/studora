export default function SettingsPrivacyPage() {
  return (
    <div className="space-y-5 pb-8 pt-1">
      <section>
        <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
          Privacy
        </span>
        <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
          Privacy & Security
        </h1>
        <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
          Control what appears on your student profile and how your activity is
          used across Studora.
        </p>
      </section>

      <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 shadow-[var(--student-shadow)] sm:px-5">
        {["Show department on profile", "Show level on profile", "Allow profile discovery"].map(
          (label) => (
            <label
              key={label}
              className="flex items-center justify-between gap-4 border-b border-[var(--student-border)] py-4 first:pt-0 last:border-0 last:pb-0"
            >
              <span className="text-[14px] font-medium text-[var(--student-text)]">
                {label}
              </span>
              <input
                type="checkbox"
                defaultChecked
                className="h-5 w-5 accent-[var(--student-accent)]"
              />
            </label>
          ),
        )}
      </section>
    </div>
  );
}
