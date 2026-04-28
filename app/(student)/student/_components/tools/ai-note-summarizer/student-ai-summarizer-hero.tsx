import { AI_SUMMARIZER_MAX_USAGE } from "./student-ai-summarizer-data";
import { StudentAiSummarizerProBadge } from "../shared/student-ai-summarizer-pro-badge";

export function StudentAiSummarizerHero({ usage }: { usage: number }) {
  return (
    <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <div className="min-w-0">
            <StudentAiSummarizerProBadge />
            <h1 className="mt-2.5 text-[20px] font-semibold leading-tight tracking-tight text-[var(--student-text)]">
              AI Note Summarizer
            </h1>
            <p className="mt-1.5 text-[13px] leading-6 text-[var(--student-text-muted)]">
              Convert long notes into concise key points you can revise in
              minutes.
            </p>
          </div>
        </div>
        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--student-surface-alt)] px-3.5 py-2 text-[13px] font-semibold text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
          Usage <span className="text-[var(--student-accent)]">{usage}</span> /{" "}
          {AI_SUMMARIZER_MAX_USAGE}
        </div>
      </div>
    </div>
  );
}
