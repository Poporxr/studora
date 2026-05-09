import { Sparkles } from "lucide-react";

export function StudentAiSummarizerSummaryResult({
  content,
}: {
  content: string;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)] dark:text-[var(--student-accent)]">
          <Sparkles className="h-4 w-4" strokeWidth={2.05} />
        </span>
        <p className="text-[13px] font-semibold text-[var(--student-text)]">
          Key points
        </p>
      </div>

      <ul className="space-y-2.5">
        {content
          .split("\n")
          .filter(Boolean)
          .map((line, index) => (
            <li key={index} className="flex items-start gap-2.5">
              <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-[var(--student-accent)]" />
              <span className="text-[13px] leading-relaxed text-[var(--student-text-muted)]">
                {line}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}
