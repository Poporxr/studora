"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { updateSubmissionDescription } from "../../submissions/actions";

type AdminSubmissionDescriptionEditorProps = {
  description: string;
  isEditable: boolean;
  submissionId: string;
};

export function AdminSubmissionDescriptionEditor({
  description,
  isEditable,
  submissionId,
}: AdminSubmissionDescriptionEditorProps) {
  const [draft, setDraft] = useState(description);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { showToast } = useToast();
  const isDirty = draft.trim() !== description.trim();

  function saveDescription() {
    const nextDescription = draft.trim();

    if (nextDescription.length > 300) {
      setError("Description must be 300 characters or fewer.");
      return;
    }

    startTransition(() => {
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

  if (!isEditable) {
    return (
      <p className="text-[13px] leading-6 text-slate-300">
        {description || "No description was saved for this submission."}
      </p>
    );
  }

  return (
    <div className="space-y-3">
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
            disabled={!isDirty || isPending}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-indigo-500/30 bg-indigo-500/12 px-3 text-[12.5px] font-semibold text-indigo-200 transition hover:bg-indigo-500/16 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
