"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, CheckCircle2, X } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { approveSubmission, rejectSubmission } from "../../submissions/actions";

type SubmissionReviewStatus = "Pending" | "Approved" | "Rejected";

type AdminSubmissionDetailActionsProps = {
  fileName: string;
  status: SubmissionReviewStatus;
  submissionId: string;
};

type ActiveModal = "approve" | "reject" | null;

export function AdminSubmissionDetailActions({
  fileName,
  status,
  submissionId,
}: AdminSubmissionDetailActionsProps) {
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();
  const isRejected = status === "Rejected";
  const isApproved = status === "Approved";
  const canReview = status === "Pending";

  function resetModal() {
    setActiveModal(null);
    setReason("");
    setError("");
  }

  function closeModal() {
    if (isPending) return;
    resetModal();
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
      <div className="grid gap-2.5">
        {canReview ? (
          <>
            <button
              type="button"
              onClick={() => setActiveModal("approve")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-emerald-500/45 bg-emerald-500/10 text-[13px] font-semibold text-emerald-300 transition hover:bg-emerald-500/15"
            >
              <Check className="h-4 w-4" />
              Approve
            </button>
            <button
              type="button"
              onClick={() => setActiveModal("reject")}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-rose-500/45 bg-rose-500/10 text-[13px] font-semibold text-rose-300 transition hover:bg-rose-500/15"
            >
              <X className="h-4 w-4" />
              Reject
            </button>
          </>
        ) : (
          <div
            className={`rounded-[12px] border px-3 py-3 text-[12.5px] leading-5 ${
              isRejected
                ? "border-rose-500/25 bg-rose-500/10 text-rose-200"
                : "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
            }`}
          >
            {isRejected
              ? "This submission has already been rejected and cannot be approved again."
              : isApproved
                ? "This submission has already been approved and is no longer in the review queue."
                : "This submission is not currently available for review actions."}
          </div>
        )}
      </div>

      {activeModal ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/72 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-detail-action-title"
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
                id="submission-detail-action-title"
                className="text-[18px] font-semibold tracking-[-0.03em] text-slate-50"
              >
                {activeModal === "approve"
                  ? "Approve submission?"
                  : "Reject submission?"}
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-slate-400">
                {activeModal === "approve"
                  ? `${fileName} will be approved, and the uploader will receive email and in-app notifications.`
                  : `${fileName} will be rejected. Add a clear reason for the student before confirming.`}
              </p>
            </div>

            {activeModal === "reject" ? (
              <div className="mt-4">
                <label
                  htmlFor={`detail-reject-reason-${submissionId}`}
                  className="text-[12px] font-medium text-slate-300"
                >
                  Rejection reason
                </label>
                <textarea
                  id={`detail-reject-reason-${submissionId}`}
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
            ) : error ? (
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
