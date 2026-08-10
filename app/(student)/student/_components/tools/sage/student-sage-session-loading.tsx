import { ArrowLeft, MoreHorizontal, Paperclip } from "lucide-react";

function LoadingLine({ className = "" }: { className?: string }) {
  return (
    <span
      className={`block animate-pulse rounded-full bg-[var(--student-surface-alt)] ${className}`}
    />
  );
}

export function StudentSageChatSessionLoading() {
  return (
    <div className="fixed inset-x-0 top-0 z-40 flex h-dvh flex-col overflow-hidden bg-[var(--student-shell)] md:left-[96px] lg:left-[264px]">
      <header className="z-10 flex h-[64px] shrink-0 items-center justify-between gap-2.5 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-3 shadow-[0_4px_14px_rgba(15,23,42,0.04)] sm:px-4 md:h-[76px]">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] sm:h-9 sm:w-9">
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </span>

        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <LoadingLine className="h-8 w-8 shrink-0 rounded-[12px] sm:h-9 sm:w-9 sm:rounded-[13px]" />
          <div className="min-w-0 flex-1 space-y-2">
            <LoadingLine className="h-3.5 w-44 max-w-full" />
            <LoadingLine className="h-2.5 w-56 max-w-[75%]" />
          </div>
        </div>

        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] sm:h-9 sm:w-9">
          <MoreHorizontal className="h-4.5 w-4.5" strokeWidth={2} />
        </span>
      </header>

      <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="mx-auto w-full max-w-[960px] space-y-5">
          <div className="flex justify-start">
            <div className="w-[78%] max-w-[680px] space-y-2">
              <LoadingLine className="h-3.5 w-32" />
              <LoadingLine className="h-3.5 w-full" />
              <LoadingLine className="h-3.5 w-[86%]" />
              <LoadingLine className="h-3.5 w-[64%]" />
            </div>
          </div>

          <div className="flex justify-end">
            <LoadingLine className="h-11 w-[58%] max-w-[420px] rounded-[16px]" />
          </div>

          <div className="flex justify-start">
            <div className="w-[82%] max-w-[720px] space-y-2">
              <LoadingLine className="h-3.5 w-40" />
              <LoadingLine className="h-3.5 w-full" />
              <LoadingLine className="h-3.5 w-[92%]" />
              <LoadingLine className="h-3.5 w-[74%]" />
              <LoadingLine className="h-3.5 w-[48%]" />
            </div>
          </div>
        </div>
      </main>

      <div className="shrink-0 border-t border-[var(--student-border)] bg-[var(--student-shell)]/95 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-2 backdrop-blur-xl">
        <div className="mx-auto max-w-[960px]">
          <div className="flex items-end gap-2.5 rounded-[28px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.10)]">
            <Paperclip className="mb-2 h-[17px] w-[17px] shrink-0 text-[var(--student-text-muted)]" strokeWidth={2} />
            <LoadingLine className="my-2 h-4 flex-1" />
            <LoadingLine className="mb-0.5 h-9 w-9 shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
