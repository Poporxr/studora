"use client";

import {
  Check,
  Copy,
  Download,
  Eye,
  Flag,
  MoreVertical,
  Paperclip,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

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
};

export function StudentResourceQuickActions({
  resourceId,
  title,
  fileUrl,
  downloadUrl,
  isBookmarked,
  buttonClassName,
}: StudentResourceQuickActionsProps) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [saved, setSaved] = useState(Boolean(isBookmarked));
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleSaveBookmark() {
    if (isPending) {
      setOpen(false);
      return;
    }

    const nextSaved = !saved;

    startTransition(async () => {
      const result = await bookmarkStudentCourseResource(resourceId, nextSaved);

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
    "flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]";
  const triggerClassName =
    buttonClassName ??
    "inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface)]";
  const materialHref = `/student/resource/${resourceId}`;

  return (
    <div className="relative z-20" ref={menuRef}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Open actions for ${title}`}
        onClick={() => setOpen((current) => !current)}
        className={triggerClassName}
      >
        <MoreVertical className="h-[15px] w-[15px]" strokeWidth={2} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-8 z-[90] w-48 rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_18px_48px_rgba(15,23,42,0.16)]"
        >
          {downloadUrl || fileUrl ? (
            <a
              href={downloadUrl ?? fileUrl}
              download
              role="menuitem"
              className={menuItemClass}
              onClick={() => setOpen(false)}
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2} />
              Download
            </a>
          ) : (
            <button
              type="button"
              role="menuitem"
              disabled
              className={`${menuItemClass} ${disabledActionClass}`}
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2} />
              Download unavailable
            </button>
          )}

          <Link
            href={materialHref}
            role="menuitem"
            className={menuItemClass}
            onClick={() => setOpen(false)}
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={2} />
            Preview resource
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={handleSaveBookmark}
            disabled={isPending}
            className={`${menuItemClass} ${
              saved || isPending ? "text-[var(--student-accent)]" : ""
            }`}
          >
            {saved ? (
              <Check className="h-3.5 w-3.5" strokeWidth={2} />
            ) : (
              <Paperclip className="h-3.5 w-3.5" strokeWidth={2} />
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
            role="menuitem"
            onClick={handleCopyLink}
            className={menuItemClass}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" strokeWidth={2} />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={2} />
            )}
            {copied ? "Copied link" : "Copy link"}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setAiOpen(true);
            }}
            className={menuItemClass}
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            Open with Sage
          </button>

          <div className="my-1 h-px bg-[var(--student-border)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setReportOpen(true);
            }}
            className={`${menuItemClass} text-rose-600 hover:bg-rose-500/10`}
          >
            <Flag className="h-3.5 w-3.5" strokeWidth={2} />
            Report resource
          </button>
        </div>
      ) : null}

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
