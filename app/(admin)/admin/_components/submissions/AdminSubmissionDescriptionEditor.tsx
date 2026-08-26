"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bot, Loader2, Save } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import {
  generateSubmissionDescription,
  updateSubmissionDescription,
} from "../../submissions/actions";

type AdminSubmissionDescriptionEditorProps = {
  canGenerate: boolean;
  description: string;
  generateDisabledReason?: string | null;
  isEditable: boolean;
  submissionId: string;
};

export function AdminSubmissionDescriptionEditor({
  canGenerate,
  description,
  generateDisabledReason,
  isEditable,
  submissionId,
}: AdminSubmissionDescriptionEditorProps) {
  const [draft, setDraft] = useState(description);
  const [error, setError] = useState("");
  const [isGeneratePending, startGenerateTransition] = useTransition();
  const [isSavePending, startSaveTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();
  const isDirty = draft.trim() !== description.trim();

  function saveDescription() {
    const nextDescription = draft.trim();

    if (nextDescription.length > 300) {
      setError("Description must be 300 characters or fewer.");
      return;
    }

    startSaveTransition(() => {
      updateSubmissionDescription(submissionId, nextDescription)
        .then((result) => {
          setError("");
          showToast({
            title: "Description saved",
            description: result.message,
            variant: "success",
          });
          router.refresh();
        })
        .catch((caught: unknown) => {
          const message =
            caught instanceof Error
              ? caught.message
              : "Unable to update this description.";
          setError(message);
          showToast({
            title: "Description update failed",
            description: message,
            variant: "error",
          });
        });
    });
  }

  function generateDescription() {
    if (!canGenerate) {
      setError(generateDisabledReason || "Process the document before generating a description.");
      return;
    }

    startGenerateTransition(() => {
      generateSubmissionDescription(submissionId)
        .then((result) => {
          if (!result.generated) {
            setError(result.message);
            showToast({
              title: "Generation needs another try",
              description: result.message,
              variant: "error",
            });
            return;
          }

          setError("");
          showToast({
            title: "Description generated",
            description: result.message,
            variant: "success",
          });
          router.refresh();
        })
        .catch((caught: unknown) => {
          const message =
            caught instanceof Error
              ? caught.message
              : "Unable to generate a description.";
          setError(message);
          showToast({
            title: "Generation failed",
            description: message,
            variant: "error",
          });
        });
    });
  }

  if (!isEditable) {
    return (
      <p className="text-[13px] leading-6 text-slate-300">
        {description || "No description was saved for this submission."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-slate-500">
          Generate from processed text, then edit before approval.
        </p>
        <button
          type="button"
          onClick={generateDescription}
          disabled={!canGenerate || isGeneratePending || isSavePending}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-sky-500/30 bg-sky-500/12 px-3 text-[12.5px] font-semibold text-sky-200 transition hover:bg-sky-500/16 disabled:cursor-not-allowed disabled:opacity-60"
          title={!canGenerate ? generateDisabledReason || undefined : undefined}
        >
          {isGeneratePending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Bot className="h-4 w-4" />
          )}
          {isGeneratePending ? "Generating..." : "Auto generate"}
        </button>
      </div>

      <textarea
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setError("");
        }}
        maxLength={300}
        placeholder="Generated description will appear here after processing..."
        className="min-h-[108px] w-full resize-none rounded-[11px] border border-[#25314d] bg-[#0b1120] px-3 py-2 text-[13px] leading-6 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-500/45"
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {error ? (
            <p className="text-[12px] text-rose-300">{error}</p>
          ) : (
            <p className="text-[12px] text-slate-500">
              Admins can adjust this before approving the resource.
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[11px] text-slate-500">{draft.length} / 300</span>
          <button
            type="button"
            onClick={saveDescription}
            disabled={!isDirty || isSavePending || isGeneratePending}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-indigo-500/30 bg-indigo-500/12 px-3 text-[12.5px] font-semibold text-indigo-200 transition hover:bg-indigo-500/16 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isSavePending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
