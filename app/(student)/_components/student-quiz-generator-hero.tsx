import { CheckSquare, Lock } from "lucide-react";

function ProBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-indigo-600 ring-1 ring-indigo-200">
      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
      Pro Tool
    </span>
  );
}

export function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(79,70,229,0.3)]">
      {n}
    </span>
  );
}

export function QuizHero({ usage, maxUsage }: { usage: number; maxUsage: number }) {
  return (
    <div className="relative overflow-hidden rounded-[24px] border border-[#e2e8f0] bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)] sm:p-5">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-8 top-0 h-24 w-24 rounded-full bg-violet-200/45 blur-3xl" />
        <div className="absolute -left-8 bottom-0 h-24 w-24 rounded-full bg-indigo-100/70 blur-3xl" />
      </div>

      <div className="relative flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] border border-indigo-100 bg-[linear-gradient(180deg,#ede9fe_0%,#8b5cf6_100%)] shadow-[0_12px_24px_rgba(124,58,237,0.18)] sm:h-[72px] sm:w-[72px] sm:rounded-[20px]">
              <CheckSquare className="h-7 w-7 text-white sm:h-8 sm:w-8" strokeWidth={2} />
            </div>

            <div className="min-w-0">
              <ProBadge />
              <h1 className="mt-2 text-[20px] font-semibold leading-tight tracking-tight text-slate-950 sm:mt-2.5 sm:text-[22px]">
                Quiz Generator
              </h1>
              <p className="mt-1.5 max-w-[28rem] text-[13px] leading-6 text-slate-500 sm:text-[14px]">
                Create practice quizzes from your notes and test yourself.
              </p>
            </div>
          </div>

          <div className="hidden h-12 min-w-[88px] items-center justify-center rounded-[16px] border border-violet-100 bg-violet-50/80 px-3 text-right sm:flex">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-violet-600">
              Smart Quiz
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex self-start rounded-full bg-slate-100 px-3.5 py-2 text-[13px] font-semibold text-slate-700 ring-1 ring-slate-200">
            Usage: <span className="ml-1 text-indigo-600">{usage}</span> / {maxUsage}
          </div>
        </div>
      </div>
    </div>
  );
}
