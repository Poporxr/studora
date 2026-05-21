"use client";

import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useState } from "react";

type AdminConfirmModalTone = "danger" | "success" | "default";

type AdminConfirmModalProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  requireReason?: boolean;
  tone?: AdminConfirmModalTone;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
};

const toneStyles: Record<
  AdminConfirmModalTone,
  {
    icon: string;
    button: string;
  }
> = {
  danger: {
    icon: "border-rose-500/20 bg-rose-500/10 text-rose-300",
    button:
      "border-rose-500/20 bg-rose-500 text-white hover:bg-rose-400 shadow-[0_14px_28px_rgba(244,63,94,0.2)]",
  },
  success: {
    icon: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
    button:
      "border-emerald-500/20 bg-emerald-500 text-white hover:bg-emerald-400 shadow-[0_14px_28px_rgba(16,185,129,0.18)]",
  },
  default: {
    icon: "border-violet-500/20 bg-violet-500/10 text-violet-300",
    button:
      "border-violet-500/20 bg-violet-600 text-white hover:bg-violet-500 shadow-[0_14px_28px_rgba(124,58,237,0.2)]",
  },
};

export function AdminConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  reasonLabel = "Reason",
  reasonPlaceholder = "Explain what guideline was violated...",
  requireReason = false,
  tone = "default",
  onClose,
  onConfirm,
}: AdminConfirmModalProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  const styles = toneStyles[tone];
  const Icon = tone === "success" ? CheckCircle2 : AlertTriangle;
  const trimmedReason = reason.trim();

  function resetReasonState() {
    setReason("");
    setError("");
  }

  function handleClose() {
    resetReasonState();
    onClose();
  }

  function handleConfirm() {
    if (requireReason && trimmedReason.length < 8) {
      setError("Add a clear reason before confirming.");
      return;
    }

    resetReasonState();
    onConfirm(trimmedReason);
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/72 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
    >
      <button
        type="button"
        aria-label="Close confirmation modal"
        className="absolute inset-0 cursor-default"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-[420px] overflow-hidden rounded-[18px] border border-[#25314d] bg-[linear-gradient(180deg,#10172b_0%,#080d1d_100%)] p-5 shadow-[0_28px_80px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border ${styles.icon}`}>
            <Icon className="h-5 w-5" strokeWidth={2.1} />
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-violet-500/25 hover:text-slate-100"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        <div className="mt-4">
          <h2
            id="admin-confirm-title"
            className="text-[18px] font-semibold tracking-[-0.03em] text-slate-50"
          >
            {title}
          </h2>
          <p className="mt-2 text-[13px] leading-6 text-slate-400">
            {description}
          </p>
          {requireReason ? (
            <div className="mt-4">
              <label
                htmlFor="admin-confirm-reason"
                className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400"
              >
                {reasonLabel}
              </label>
              <textarea
                id="admin-confirm-reason"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value.slice(0, 500));
                  setError("");
                }}
                placeholder={reasonPlaceholder}
                className="mt-2 min-h-[104px] w-full resize-none rounded-[13px] border border-[#25314d] bg-[#0b1120] px-3.5 py-3 text-[13px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-violet-500/35"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-[11px] text-rose-300">{error}</p>
                <p className="shrink-0 text-[11px] text-slate-500">
                  {reason.length} / 500
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-10 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-semibold text-slate-200 transition hover:border-violet-500/25 hover:bg-[#10172a]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`inline-flex h-10 items-center justify-center rounded-[11px] border px-4 text-[13px] font-semibold transition ${styles.button}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
