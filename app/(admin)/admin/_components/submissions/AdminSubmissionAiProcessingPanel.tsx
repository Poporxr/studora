"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bot, CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import {
  retryResourceAiProcessing,
  retryResourceThumbnailGeneration,
} from "../../resources/actions";
import {
  retrySubmissionAiProcessing,
  retrySubmissionThumbnailGeneration,
} from "../../submissions/actions";

type AdminSubmissionAiProcessingPanelProps = {
  chunkCount: number;
  error: string | null;
  hasThumbnail?: boolean;
  resourceId?: string;
  status: string;
  submissionId?: string;
};

function getStatusTone(status: string) {
  if (status === "READY") {
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-200";
  }

  if (status === "FAILED") {
    return "border-rose-500/25 bg-rose-500/10 text-rose-200";
  }

  if (status === "PENDING") {
    return "border-sky-500/25 bg-sky-500/10 text-sky-200";
  }

  if (status === "UNSUPPORTED") {
    return "border-amber-500/25 bg-amber-500/10 text-amber-200";
  }

  return "border-slate-500/25 bg-slate-500/10 text-slate-200";
}

export function AdminSubmissionAiProcessingPanel({
  chunkCount,
  error,
  hasThumbnail = true,
  resourceId,
  status,
  submissionId,
}: AdminSubmissionAiProcessingPanelProps) {
  const [message, setMessage] = useState(error ?? "");
  const [isPending, startTransition] = useTransition();
  const [isThumbnailPending, startThumbnailTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();
  const displayMessage =
    status === "FAILED" || status === "UNSUPPORTED"
      ? error || message
      : message || error || "";
  const canRetry =
    status === "FAILED" ||
    status === "NOT_STARTED" ||
    status === "PENDING" ||
    (status === "READY_WITH_WARNINGS" && Boolean(error)) ||
    status === "UNSUPPORTED";

  useEffect(() => {
    if (status !== "PENDING") {
      return;
    }

    const intervalId = window.setInterval(() => {
      router.refresh();
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [router, status]);

  function retryProcessing() {
    startTransition(() => {
      const retry = resourceId
        ? retryResourceAiProcessing(resourceId)
        : submissionId
          ? retrySubmissionAiProcessing(submissionId)
          : Promise.reject(new Error("No resource or submission was selected."));

      retry
        .then((result) => {
          setMessage(result.message);
          showToast({
            title:
              result.status === "READY"
                ? "AI preparation complete"
                : "AI preparation updated",
            description: result.message,
            variant: result.status === "FAILED" ? "error" : "success",
          });
          router.refresh();
        })
        .catch((caught: unknown) => {
          const nextMessage =
            caught instanceof Error
              ? caught.message
              : "Could not prepare this document for AI.";
          setMessage(nextMessage);
          showToast({
            title: "AI preparation failed",
            description: nextMessage,
            variant: "error",
          });
        });
    });
  }

  function retryThumbnail() {
    startThumbnailTransition(() => {
      const retry = resourceId
        ? retryResourceThumbnailGeneration(resourceId)
        : submissionId
          ? retrySubmissionThumbnailGeneration(submissionId)
          : Promise.reject(new Error("No resource or submission was selected."));

      retry
        .then((result) => {
          setMessage(result.message);
          showToast({
            title: "Thumbnail regenerated",
            description: result.message,
            variant: "success",
          });
          router.refresh();
        })
        .catch((caught: unknown) => {
          const nextMessage =
            caught instanceof Error
              ? caught.message
              : "Could not regenerate this document thumbnail.";
          setMessage(nextMessage);
          showToast({
            title: "Thumbnail retry failed",
            description: nextMessage,
            variant: "error",
          });
        });
    });
  }

  return (
    <div className="space-y-3">
      <div className={`rounded-[12px] border px-3 py-3 ${getStatusTone(status)}`}>
        <div className="flex items-center gap-2">
          {status === "READY" ? (
            <CheckCircle2 className="h-4 w-4" strokeWidth={2.2} />
          ) : status === "FAILED" || status === "UNSUPPORTED" ? (
            <XCircle className="h-4 w-4" strokeWidth={2.2} />
          ) : status === "PENDING" ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
          ) : (
            <Bot className="h-4 w-4" strokeWidth={2.2} />
          )}
          <p className="text-[12.5px] font-semibold">
            {status.replaceAll("_", " ")}
          </p>
        </div>
        <p className="mt-2 text-[12px] leading-5 opacity-85">
          {status === "READY"
            ? `${chunkCount} reusable AI chunk${
                chunkCount === 1 ? "" : "s"
              } saved.`
            : displayMessage || "AI preparation runs after upload."}
        </p>
      </div>

      {canRetry ? (
        <button
          type="button"
          onClick={retryProcessing}
          disabled={isPending}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-sky-500/35 bg-sky-500/10 text-[13px] font-semibold text-sky-200 transition hover:bg-sky-500/15 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          {isPending ? "Preparing..." : "Retry AI preparation"}
        </button>
      ) : null}

      {!hasThumbnail ? (
        <button
          type="button"
          onClick={retryThumbnail}
          disabled={isThumbnailPending}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-amber-500/35 bg-amber-500/10 text-[13px] font-semibold text-amber-200 transition hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isThumbnailPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          {isThumbnailPending ? "Generating..." : "Retry thumbnail"}
        </button>
      ) : null}
    </div>
  );
}
