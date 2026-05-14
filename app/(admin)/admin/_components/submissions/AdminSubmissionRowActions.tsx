"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, MoreVertical, X } from "lucide-react";
import { useRouter } from "next/navigation";

import { useToast } from "@/components/providers/toast-provider";
import { approveSubmission, rejectSubmission } from "../../submissions/actions";

type AdminSubmissionRowActionsProps = {
  canApprove?: boolean;
  canReject?: boolean;
  courseHref: string | null;
  fileName: string;
  fileUrl: string | null;
  submissionHref: string;
  submissionId: string;
};

type ActiveModal = "approve" | "reject" | null;

export function AdminSubmissionRowActions({
  canApprove = true,
  canReject = true,
  courseHref,
  fileName,
  fileUrl,
  submissionHref,
  submissionId,
}: AdminSubmissionRowActionsProps) {
  const [open, setOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function closeModal() {
    if (isPending) return;
    resetModal();
  }

  function resetModal() {
    setActiveModal(null);
    setReason("");
    setError("");
  }

  function handleApprove() {
    startTransition(() => {
      approveSubmission(submissionId)
        .then((result) => {
          resetModal();
          showToast({
            title: result.emailSent ? "Submission approved" : "Approved with warning",
            description: result.message,
            variant: result.emailSent ? "success" : "info",
          });
          router.refresh();
        })
        .catch((caught: unknown) => {
          const message =
            caught instanceof Error
              ? caught.message
              : "Unable to approve this submission.";
          setError(message);
          showToast({
            title: "Approval failed",
            description: message,
            variant: "error",
          });
        });
    });
  }

  function handleReject() {
    const trimmedReason = reason.trim();

    if (!trimmedReason) {
      setError("Enter a reason before rejecting this submission.");
      return;
    }

    startTransition(() => {
      rejectSubmission(submissionId, trimmedReason)
        .then((result) => {
          resetModal();
          showToast({
            title: result.emailSent ? "Submission rejected" : "Rejected with warning",
            description: result.message,
            variant: result.emailSent ? "success" : "info",
          });
          router.refresh();
        })
        .catch((caught: unknown) => {
          const message =
            caught instanceof Error
              ? caught.message
              : "Unable to reject this submission.";
          setError(message);
          showToast({
            title: "Rejection failed",
            description: message,
            variant: "error",
          });
        });
    });
  }

  return (
    <>
      <div className="flex justify-center">
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
            aria-label={`Open actions for ${fileName}`}
            aria-expanded={open}
          >
            <MoreVertical size={12.5} />
          </button>

          {open ? (
            <div className="absolute right-0 top-9 z-50 w-44 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
              <Link
                href={submissionHref}
                className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
              >
                View submission
              </Link>
              {courseHref ? (
                <Link
                  href={courseHref}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                >
                  View course
                </Link>
              ) : null}
              {fileUrl ? (
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                >
                  Open file
                </a>
              ) : null}
              {canApprove ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setActiveModal("approve");
                  }}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-emerald-300 transition hover:bg-emerald-500/10"
                >
                  Approve
                </button>
              ) : null}
              {canReject ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setActiveModal("reject");
                  }}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                >
                  Reject
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {activeModal ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/72 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-action-title"
        >
          <button
            type="button"
            aria-label="Close modal"
            className="absolute inset-0 cursor-default"
            onClick={closeModal}
          />

          <div className="relative w-full max-w-[440px] overflow-hidden rounded-[18px] border border-[#25314d] bg-[linear-gradient(180deg,#10172b_0%,#080d1d_100%)] p-5 shadow-[0_28px_80px_rgba(0,0,0,0.45)]">
            <div className="flex items-start justify-between gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border ${
                  activeModal === "approve"
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                    : "border-rose-500/20 bg-rose-500/10 text-rose-300"
                }`}
              >
                {activeModal === "approve" ? (
                  <CheckCircle2 className="h-5 w-5" strokeWidth={2.1} />
                ) : (
                  <AlertTriangle className="h-5 w-5" strokeWidth={2.1} />
                )}
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-violet-500/25 hover:text-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>

            <div className="mt-4">
              <h2
                id="submission-action-title"
                className="text-[18px] font-semibold tracking-[-0.03em] text-slate-50"
              >
                {activeModal === "approve"
                  ? "Approve submission?"
                  : "Reject submission?"}
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-slate-400">
                {activeModal === "approve"
                  ? `${fileName} will be marked approved and removed from this review table.`
                  : `${fileName} will be rejected. Add a clear reason for the student before confirming.`}
              </p>
            </div>

            {activeModal === "reject" ? (
              <div className="mt-4">
                <label
                  htmlFor={`reject-reason-${submissionId}`}
                  className="text-[12px] font-medium text-slate-300"
                >
                  Rejection reason
                </label>
                <textarea
                  id={`reject-reason-${submissionId}`}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setError("");
                  }}
                  maxLength={500}
                  className="mt-2 min-h-[108px] w-full resize-none rounded-[11px] border border-[#25314d] bg-[#0b1120] px-3 py-2 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-rose-500/45"
                  placeholder="Explain why this submission is being rejected..."
                />
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <p className="text-[11px] text-rose-300">{error}</p>
                  <p className="shrink-0 text-[11px] text-slate-500">
                    {reason.length} / 500
                  </p>
                </div>
              </div>
            ) : null}

            {activeModal === "approve" && error ? (
              <p className="mt-4 text-[12px] text-rose-300">{error}</p>
            ) : null}

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-semibold text-slate-200 transition hover:border-violet-500/25 hover:bg-[#10172a] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={activeModal === "approve" ? handleApprove : handleReject}
                disabled={isPending}
                className={`inline-flex h-10 items-center justify-center rounded-[11px] border px-4 text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  activeModal === "approve"
                    ? "border-emerald-500/20 bg-emerald-500 text-white shadow-[0_14px_28px_rgba(16,185,129,0.18)] hover:bg-emerald-400"
                    : "border-rose-500/20 bg-rose-500 text-white shadow-[0_14px_28px_rgba(244,63,94,0.2)] hover:bg-rose-400"
                }`}
              >
                {isPending
                  ? "Working..."
                  : activeModal === "approve"
                    ? "Approve submission"
                    : "Reject submission"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

