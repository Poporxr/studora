"use client";

import { AlertTriangle, CheckCircle2, Flag, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useId, useState, useTransition } from "react";
import { clientRateLimitedFetch, clampRateLimitedInput } from "@/lib/client-rate-limit";
import { useToast } from "@/components/providers/toast-provider";

type ResourceReportReason =
  | "INAPPROPRIATE"
  | "COPYRIGHT"
  | "MISLEADING"
  | "SPAM"
  | "WRONG_COURSE"
  | "BROKEN_FILE"
  | "OTHER";

type StudentResourceReportDialogProps = {
  onClose: () => void;
  open: boolean;
  resourceId: string;
  resourceTitle: string;
};

const reportReasons: Array<{
  description: string;
  label: string;
  value: ResourceReportReason;
}> = [
  {
    description: "Harassment, explicit content, or unsafe material.",
    label: "Inappropriate",
    value: "INAPPROPRIATE",
  },
  {
    description: "Uploaded without permission or violates ownership.",
    label: "Copyright issue",
    value: "COPYRIGHT",
  },
  {
    description: "Wrong title, false details, or deceptive content.",
    label: "Misleading",
    value: "MISLEADING",
  },
  {
    description: "Promotion, duplicate spam, or low-value upload.",
    label: "Spam",
    value: "SPAM",
  },
  {
    description: "The material is attached to the wrong course.",
    label: "Wrong course",
    value: "WRONG_COURSE",
  },
  {
    description: "The file is missing, corrupted, or cannot open.",
    label: "Broken file",
    value: "BROKEN_FILE",
  },
  {
    description: "Something else admins should review.",
    label: "Other",
    value: "OTHER",
  },
];

export function StudentResourceReportDialog({
  onClose,
  open,
  resourceId,
  resourceTitle,
}: StudentResourceReportDialogProps) {
  const { showToast } = useToast();
  const titleId = useId();
  const [reason, setReason] =
    useState<ResourceReportReason>("INAPPROPRIATE");
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleClose = useCallback(() => {
    setReason("INAPPROPRIATE");
    setNote("");
    setErrorMessage("");
    setSubmitted(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    window.dispatchEvent(
      new CustomEvent("student-mobile-nav-visibility", {
        detail: { hidden: true },
      }),
    );

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPending) {
        handleClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", {
          detail: { hidden: false },
        }),
      );
    };
  }, [handleClose, isPending, open]);

  if (!open) {
    return null;
  }

  function submitReport() {
    setErrorMessage("");

    startTransition(async () => {
      try {
        const response = await clientRateLimitedFetch(
          "/api/student/resource-reports",
          {
            body: JSON.stringify({
              note: note.trim(),
              reason,
              resourceId,
            }),
            headers: { "Content-Type": "application/json" },
            method: "POST",
          },
          {
            key: `resource-report:${resourceId}`,
            limit: 4,
            minIntervalMs: 1500,
            windowMs: 60_000,
          },
        );
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        if (!response.ok) {
          throw new Error(payload?.error ?? "Could not submit report.");
        }

        setSubmitted(true);
        showToast({
          description: "Admins can now review this resource.",
          title: "Report submitted",
          variant: "success",
        });
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : "Could not submit report.",
        );
      }
    });
  }

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[180] flex items-center justify-center bg-slate-950/60 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+5rem)] pt-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="flex max-h-[min(650px,calc(100dvh-6.5rem))] w-full max-w-[460px] flex-col overflow-hidden rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[0_24px_80px_rgba(2,6,23,0.28)] sm:max-h-[min(760px,calc(100dvh-3rem))]">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--student-border)] px-4 py-4">
          <div className="flex min-w-0 gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/15">
              <Flag className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-[15px] font-extrabold text-[var(--student-text)]"
              >
                Report resource
              </h2>
              <p className="mt-1 line-clamp-1 text-[12px] font-medium text-[var(--student-text-muted)]">
                {resourceTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            aria-label="Close report dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </header>

        {submitted ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-8 text-center [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/15">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <h3 className="mt-3 text-[15px] font-extrabold text-[var(--student-text)]">
              Thanks for the report
            </h3>
            <p className="mx-auto mt-1 max-w-[300px] text-[12.5px] leading-5 text-[var(--student-text-muted)]">
              We saved it for review. If needed, admins can take moderation
              action from this report.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-[12px] bg-[var(--student-accent)] px-5 text-[12.5px] font-bold text-white transition hover:bg-[var(--student-accent-strong)]"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-4 py-4">
            <div className="grid max-h-[min(30dvh,220px)] gap-2 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:max-h-[330px] [&::-webkit-scrollbar]:hidden">
              {reportReasons.map((item) => {
                const selected = reason === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setReason(item.value)}
                    className={`flex min-w-0 items-start gap-3 rounded-[14px] border px-3 py-2.5 text-left transition ${
                      selected
                        ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                        : "border-[var(--student-border)] bg-[var(--student-surface)] hover:bg-[var(--student-surface-alt)]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border ${
                        selected
                          ? "border-[var(--student-accent)] bg-[var(--student-accent)] shadow-[inset_0_0_0_3px_var(--student-surface)]"
                          : "border-[var(--student-border-strong)]"
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-bold text-[var(--student-text)]">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-4 text-[var(--student-text-muted)]">
                        {item.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="shrink-0 space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                Details optional
              </label>
              <textarea
                value={note}
                onChange={(event) =>
                  setNote(clampRateLimitedInput(event.target.value, 500))
                }
                rows={4}
                placeholder="Add context that helps admins review this resource..."
                className="w-full resize-none rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[12.5px] font-medium leading-5 text-[var(--student-text)] outline-none transition placeholder:text-[var(--student-text-soft)] focus:border-[var(--student-accent-border)] focus:ring-3 focus:ring-[var(--student-accent-soft)]"
              />
              <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-[var(--student-text-soft)]">
                <span>Leave blank if the reason is enough.</span>
                <span>{note.length}/500</span>
              </div>
            </div>

            {errorMessage ? (
              <p className="flex items-start gap-2 rounded-[12px] bg-rose-500/10 px-3 py-2 text-[12px] font-semibold leading-5 text-rose-600 ring-1 ring-rose-500/15">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {errorMessage}
              </p>
            ) : null}

            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--student-border)] pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-[12px] px-4 text-[12.5px] font-bold text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitReport}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[12px] bg-[var(--student-accent)] px-4 text-[12.5px] font-bold text-white transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Flag className="h-3.5 w-3.5" strokeWidth={2.2} />
                {isPending ? "Submitting..." : "Submit report"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
