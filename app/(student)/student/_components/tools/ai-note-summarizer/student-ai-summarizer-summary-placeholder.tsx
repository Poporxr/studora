import { Sparkles } from "lucide-react";

export function StudentAiSummarizerSummaryPlaceholder() {
  return (
    <div className="flex gap-4">
      <div className="min-w-0 flex-1">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)] dark:text-[var(--student-accent)]">
          <Sparkles className="h-5 w-5" strokeWidth={2.05} />
        </div>
        <h3 className="mb-1.5 text-[15px] font-semibold text-[var(--student-text)]">
          Your summary will appear here
        </h3>
        <p className="text-[12.5px] leading-relaxed text-[var(--student-text-muted)]">
          The AI will analyze your notes and generate a clear summary with the
          most important points.
        </p>
      </div>

      <div className="flex h-[90px] w-[112px] shrink-0 flex-col justify-center gap-1.5 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3">
        {[80, 100, 90, 70, 85].map((width, index) => (
          <div
            key={index}
            className="h-1.5 rounded-full bg-[var(--student-border)]"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    </div>
  );
}
