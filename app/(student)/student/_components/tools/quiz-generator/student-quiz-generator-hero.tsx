import { CheckSquare, Lock } from "lucide-react";

function ProBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--student-accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
      Pro Tool
    </span>
  );
}

export function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(29,155,240,0.3)]">
      {n}
    </span>
  );
}

export function QuizHero({
  usage,
  maxUsage,
}: {
  usage: number;
  maxUsage: number;
}) {
  const usagePercent = Math.min((usage / maxUsage) * 100, 100);

  return (
    <section className="overflow-hidden rounded-[18px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-slate-100 dark:bg-white/[0.06] sm:h-14 sm:w-14 sm:rounded-[16px]">
              <CheckSquare
                className="h-5 w-5 text-slate-600 dark:text-slate-400 sm:h-6 sm:w-6"
                strokeWidth={2}
              />
            </div>

            <div className="min-w-0">
              <ProBadge />

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <h1 className="text-[17px] font-black leading-tight tracking-tight text-slate-950 dark:text-white sm:text-[20px]">
                  Quiz Generator
                </h1>
              </div>

              <p className="mt-1 max-w-[34rem] text-[12.5px] leading-5 text-slate-400 dark:text-slate-600 sm:text-[13px] sm:leading-[1.6]">
                Create practice quizzes from your notes, test yourself faster,
                and revise with more structure.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-full items-center justify-between rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold dark:border-white/[0.06] dark:bg-white/[0.04] sm:w-auto sm:justify-start">
            <span className="text-slate-500">Usage</span>
            <span className="ml-2 text-slate-900 dark:text-white">
              <span className="text-[var(--student-accent)]">{usage}</span> / {maxUsage}
            </span>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-600">
            <span>Usage Progress</span>
            <span>{Math.round(usagePercent)}%</span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-slate-950 transition-all duration-300 dark:bg-white"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
