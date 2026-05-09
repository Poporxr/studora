import { Info } from "lucide-react";

import { AI_SUMMARIZER_TIPS } from "./student-ai-summarizer-data";

export function StudentAiSummarizerTips() {
  return (
    <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
      <div className="mb-4 flex items-center gap-2.5">
        <Info className="h-[18px] w-[18px] text-[var(--student-accent)] dark:text-[var(--student-accent)]" strokeWidth={2.05} />
        <span className="text-[14px] font-semibold text-[var(--student-text)]">
          Quick tips
        </span>
      </div>
      <div className="divide-y divide-[var(--student-border)] space-y-0">
        {AI_SUMMARIZER_TIPS.map(({ icon: Icon, text }, index) => (
          <div
            key={index}
            className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--student-surface-alt)] text-[var(--student-accent)] ring-1 ring-[var(--student-border)]">
              <Icon className="h-[15px] w-[15px]" strokeWidth={2.15} />
            </div>
            <p className="pt-1 text-[13px] leading-relaxed text-[var(--student-text-muted)]">
              {text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
