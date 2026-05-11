import { Sparkles } from "lucide-react";
import { MAX_USAGE } from "./student-pdf-chat-constants";
import { ProBadge } from "./student-pdf-chat-shared-ui";

export function PdfChatHero({ usage }: { usage: number }) {
  const usagePercent = Math.min((usage / MAX_USAGE) * 100, 100);

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] sm:rounded-[28px] sm:p-5 lg:p-6 dark:border-[var(--student-border)] dark:bg-[linear-gradient(180deg,var(--student-surface-alt)_0%,var(--student-surface)_100%)] dark:shadow-none">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-10 top-0 h-28 w-28 rounded-full bg-violet-200/40 blur-3xl dark:bg-violet-500/10" />
        <div className="absolute -left-10 bottom-0 h-28 w-28 rounded-full bg-[var(--student-accent-soft)]/80 blur-3xl dark:bg-[var(--student-accent-soft)]" />
      </div>
      <div className="relative flex flex-col gap-4">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[18px] border border-violet-200/70 bg-[linear-gradient(180deg,#ede9fe_0%,#8b5cf6_100%)] shadow-[0_12px_24px_rgba(124,58,237,0.18)] sm:h-16 sm:w-16 sm:rounded-[20px] lg:h-[72px] lg:w-[72px]">
            <Sparkles className="h-6 w-6 text-white sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
          </div>
          <div className="min-w-0">
            <ProBadge />
            <h1 className="mt-2 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[22px] lg:text-[24px]">
              PDF Chat
            </h1>
            <p className="mt-1.5 max-w-[34rem] text-[13px] leading-5 text-slate-500 sm:text-[14px] sm:leading-6 lg:text-[15px]">
              Upload a PDF, then ask questions and get focused study answers.
            </p>
          </div>
        </div>
        <div className="inline-flex w-full items-center justify-between rounded-[16px] border border-slate-200 bg-white/80 px-3.5 py-2.5 text-[13px] font-semibold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:w-auto sm:min-w-[170px] sm:justify-start sm:rounded-full sm:bg-slate-50 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-muted)] dark:text-[var(--student-text-muted)] dark:shadow-none">
          <span className="text-slate-500">Usage</span>
          <span className="ml-2 text-slate-900">
            <span className="text-[var(--student-accent)]">{usage}</span> / {MAX_USAGE}
          </span>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
            <span>Usage Progress</span>
            <span>{Math.round(usagePercent)}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/80 dark:bg-[var(--student-surface-muted)] dark:ring-[var(--student-border)]">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#8b5cf6_0%,#1d9bf0_60%,#38bdf8_100%)] transition-all duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
