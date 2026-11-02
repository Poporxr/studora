"use client";

import {
  Check,
  Copy,
  Download,
  Flag,
  MoreHorizontal,
  Paperclip,
  Sparkles,
  X,
} from "lucide-react";
import { useState, useTransition } from "react";
import { Dialog } from "radix-ui";

import { useToast } from "@/components/providers/toast-provider";
import { bookmarkStudentCourseResource } from "./student-course-resource-actions";
import { StudentResourceAiToolDialog } from "./student-resource-ai-tool-dialog";
import { StudentResourceReportDialog } from "./student-resource-report-dialog";

type StudentResourceQuickActionsProps = {
  resourceId: string;
  title: string;
  fileUrl?: string;
  downloadUrl?: string;
  isBookmarked?: boolean;
  buttonClassName?: string;
  inlineClip?: boolean;
};

export function StudentResourceQuickActions({
  resourceId,
  title,
  fileUrl,
  downloadUrl,
  isBookmarked,
  buttonClassName,
  inlineClip = false,
}: StudentResourceQuickActionsProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [saved, setSaved] = useState(Boolean(isBookmarked));
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSaveBookmark() {
    if (isPending) {
      setOpen(false);
      return;
    }

    const nextSaved = !saved;

    startTransition(async () => {
      let result;
      try { result = await bookmarkStudentCourseResource(resourceId, nextSaved); }
      catch { showToast({ title: "Couldn't save material", description: "Check your connection and try again.", variant: "error" }); return; }

      if (result.ok) {
        setSaved(result.bookmarked);
        showToast({
          title: result.bookmarked ? "Clipped" : "Removed from Clipped",
          description: result.bookmarked
            ? `${title} is now in Clipped.`
            : `${title} was removed from Clipped.`,
          variant: result.bookmarked ? "success" : "info",
        });
      } else {
        showToast({
          title: "Could not clip material",
          description: result.message,
          variant: "error",
        });
      }

      setOpen(false);
    });
  }

  async function handleCopyLink() {
    const resourceHref = materialHref;

    try {
      await navigator.clipboard.writeText(
        new URL(resourceHref, window.location.origin).toString(),
      );
      setCopied(true);
      showToast({
        title: "Link copied",
        description: "Material page link copied to clipboard.",
        variant: "success",
      });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast({
        title: "Could not copy link",
        description: "Your browser blocked clipboard access.",
        variant: "error",
      });
    }

    setOpen(false);
  }

  const disabledActionClass =
    "cursor-not-allowed text-[var(--student-text-muted)] opacity-45";
  const menuItemClass =
    "flex min-h-12 w-full items-center gap-4 rounded-xl px-1 py-3 text-left text-sm font-semibold text-slate-950 transition hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 dark:text-white";
  const triggerClassName =
    buttonClassName ??
    "inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface)]";
  const materialHref = `/student/home?document=${resourceId}`;

  return (
    <div className={inlineClip ? "mt-2 flex min-w-0 items-center justify-between gap-1" : ""}>
      {inlineClip && <button type="button" onClick={() => setAiOpen(true)} className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full px-1 text-left text-xs font-semibold text-[var(--student-accent)]"><Sparkles size={16} className="shrink-0" /><span>Study with Sage</span></button>}
      <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Open actions for ${title}`}
        className={inlineClip ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--student-text-muted)]" : triggerClassName}
      >
        <MoreHorizontal size={20} />
      </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-sm" />
        <Dialog.Content className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[91] max-h-[85dvh] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 overflow-y-auto rounded-[32px] bg-white p-6 text-slate-950 shadow-2xl outline-none dark:bg-[#141414] dark:text-white md:bottom-auto md:top-1/2 md:-translate-y-1/2">
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-xl font-bold">Resource actions</Dialog.Title>
            <Dialog.Close aria-label="Close resource actions" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X size={22} /></Dialog.Close>
          </div>
          <Dialog.Description className="mb-5 mt-1 break-words text-sm leading-5 text-slate-500 dark:text-slate-400">{title}</Dialog.Description>
          <div className="space-y-1">
          {downloadUrl || fileUrl ? (
            <a
              href={downloadUrl ?? fileUrl}
              download
              className={menuItemClass}
              onClick={() => setOpen(false)}
            >
              <Download className="h-5 w-5 shrink-0" strokeWidth={2.5} />
              Download
            </a>
          ) : (
            <button
              type="button"
              disabled
              className={`${menuItemClass} ${disabledActionClass}`}
            >
              <Download className="h-5 w-5 shrink-0" strokeWidth={2.5} />
              Download unavailable
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveBookmark}
            disabled={isPending}
            className={`${menuItemClass} ${
              saved || isPending ? "text-[var(--student-accent)]" : ""
            }`}
          >
            {saved ? (
              <Check className="h-5 w-5 shrink-0" strokeWidth={2.5} />
            ) : (
              <Paperclip className="h-5 w-5 shrink-0" strokeWidth={2.5} />
            )}
            {isPending
              ? saved
                ? "Removing..."
                : "Clipping..."
              : saved
                ? "Remove from Clipped"
                : "Clip"}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className={menuItemClass}
          >
            {copied ? (
              <Check className="h-5 w-5 shrink-0" strokeWidth={2.5} />
            ) : (
              <Copy className="h-5 w-5 shrink-0" strokeWidth={2.5} />
            )}
            {copied ? "Copied link" : "Copy link"}
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setReportOpen(true);
            }}
            className={menuItemClass}
          >
            <Flag className="h-5 w-5 shrink-0" strokeWidth={2.5} />
            Report resource
          </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
      </Dialog.Root>

      <StudentResourceReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        resourceId={resourceId}
        resourceTitle={title}
      />
      <StudentResourceAiToolDialog
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        resourceId={resourceId}
        title={title}
      />
    </div>
  );
}
