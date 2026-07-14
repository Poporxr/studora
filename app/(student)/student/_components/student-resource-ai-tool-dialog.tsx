"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpenText,
  ClipboardCheck,
  ClipboardPen,
  FileText,
  Loader2,
  MessageSquareText,
  X,
  type LucideIcon,
} from "lucide-react";

import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

type ResourceAiDocumentStatus =
  | "FAILED"
  | "NOT_STARTED"
  | "PENDING"
  | "READY"
  | "READY_WITH_WARNINGS"
  | "LOW_CONFIDENCE_EXTRACTION"
  | "OCR_REQUIRED"
  | "UNSUPPORTED";

type ResourceAiToolOption = {
  description: string;
  href: string;
  id: string;
  label: string;
};

type ResourceAiToolsPayload = {
  document: {
    id: string;
    processingError: string | null;
    processingStatus: ResourceAiDocumentStatus;
  } | null;
  error?: string;
  resource: {
    id: string;
    title: string;
    type: string;
  };
  tools: ResourceAiToolOption[];
};

function getToolIcon(toolId: string): LucideIcon {
  if (toolId === "pdf-chat") return MessageSquareText;
  if (toolId === "note-summarizer") return FileText;
  if (toolId === "quiz-generator") return ClipboardCheck;
  if (toolId === "flashcard-generator") return BookOpenText;
  if (toolId === "assignment-analyzer") return ClipboardPen;

  return FileText;
}

export function StudentResourceAiToolDialog({
  open,
  onClose,
  resourceId,
  title,
}: {
  open: boolean;
  onClose: () => void;
  resourceId: string;
  title: string;
}) {
  const [payload, setPayload] = useState<ResourceAiToolsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pollAttempts, setPollAttempts] = useState(0);

  useEffect(() => {
    if (open) setPollAttempts(0);
  }, [open, resourceId]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 15_000);
        const response = await clientRateLimitedFetch(
          `/api/student/resources/${encodeURIComponent(resourceId)}/ai-tools`,
          { cache: "no-store", signal: controller.signal },
          {
            dedupe: true,
            key: `resource-ai-tools:${resourceId}:${refreshKey}`,
            limit: 40,
            minIntervalMs: 250,
            windowMs: 10_000,
          },
        ).finally(() => window.clearTimeout(timeout));
        const data = (await response.json().catch(() => null)) as
          | ResourceAiToolsPayload
          | null;

        if (!response.ok || !data) {
          throw new Error(data?.error ?? "Could not load AI tools.");
        }

        if (!cancelled) {
          setPayload(data);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load AI tools.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, resourceId, refreshKey]);

  const status = payload?.document?.processingStatus ?? null;
  const ready =
    status === "READY" ||
    status === "READY_WITH_WARNINGS" ||
    status === "LOW_CONFIDENCE_EXTRACTION";
  const preparing = status === "PENDING";
  const MAX_POLL_ATTEMPTS = 40; // ~140s at 3.5s/poll
  const pollTimedOut = preparing && pollAttempts >= MAX_POLL_ATTEMPTS;

  useEffect(() => {
    if (!open || !preparing || pollAttempts >= MAX_POLL_ATTEMPTS) return;

    const timer = window.setTimeout(() => {
      setPollAttempts((current) => current + 1);
      setRefreshKey((current) => current + 1);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [open, preparing, refreshKey, pollAttempts]);

  if (!open || typeof document === "undefined") return null;

  const dialog = (
    <div className="fixed inset-0 z-[90] flex items-end bg-black/45 px-3 py-4 backdrop-blur-sm transition dark:bg-black/75 sm:items-center sm:justify-center">
      <div className="w-full overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow-lg)] transition sm:max-w-[420px]">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 py-3 backdrop-blur-xl">
          <div className="min-w-0">
            <p className="text-[13px] font-black text-[var(--student-text)]">
              Open with AI
            </p>
            <p className="mt-0.5 truncate text-[12px] font-medium text-[var(--student-text-muted)]">
              {title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI tools"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
          >
            <X className="h-4 w-4" strokeWidth={2.3} />
          </button>
        </div>

        <div className="bg-[var(--student-surface)] px-4 py-4">
          {loading ? (
            <div className="flex items-center gap-3 rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--student-accent)]" />
              <p className="text-[12.5px] font-semibold text-[var(--student-text-muted)]">
                Checking available AI tools...
              </p>
            </div>
          ) : null}

          {!loading && error ? (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-3">
              <p className="text-[12.5px] font-bold text-rose-500">{error}</p>
            </div>
          ) : null}

          {!loading && !error && payload ? (
            <>
              {ready && payload.tools.length > 0 ? (
                <div className="space-y-2">
                  {payload.tools.map((tool) => {
                    const ToolIcon = getToolIcon(tool.id);
                    const href = `${tool.href}?resourceId=${encodeURIComponent(
                      resourceId,
                    )}&uploadedDocumentId=${encodeURIComponent(
                      payload.document?.id ?? "",
                    )}`;

                    return (
                      <Link
                        key={tool.id}
                        href={href}
                        onClick={onClose}
                        className="flex items-start gap-3 rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-3 transition duration-200 hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-accent)]">
                          <ToolIcon className="h-4.5 w-4.5" strokeWidth={2.25} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-black text-[var(--student-text)]">
                            {tool.label}
                          </span>
                          <span className="mt-0.5 block text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                            {tool.description}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}

              {ready && payload.tools.length === 0 ? (
                <div className="rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3">
                  <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                    No AI tool is available for this resource type yet.
                  </p>
                </div>
              ) : null}

              {preparing && !pollTimedOut ? (
                <div className="rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-3">
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--student-accent)]" />
                    <div>
                      <p className="text-[12.5px] font-black text-[var(--student-text)]">
                        Preparing this resource
                      </p>
                      <p className="mt-0.5 text-[12px] font-medium text-[var(--student-text-muted)]">
                        Try again in a moment.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {pollTimedOut ? (
                <div className="rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3">
                  <p className="text-[12.5px] font-black text-[var(--student-text)]">
                    This is taking longer than expected
                  </p>
                  <p className="mt-1 text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                    Processing is still running in the background. You can keep waiting or check back later.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPollAttempts(0);
                      setRefreshKey((current) => current + 1);
                    }}
                    className="mt-3 inline-flex rounded-full border border-[var(--student-border)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-text)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
                  >
                    Check again
                  </button>
                </div>
              ) : null}

              {status === "NOT_STARTED" ? (
                <div className="rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3">
                  <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                    AI tools are not ready for this resource yet.
                  </p>
                  <p className="mt-1 text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                    Upload the file manually inside the tool for now.
                  </p>
                </div>
              ) : null}

              {status === "UNSUPPORTED" ? (
                <div className="rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3">
                  <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                    This file type is not supported for AI yet.
                  </p>
                </div>
              ) : null}

              {status === "FAILED" ? (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-3">
                  <p className="text-[12.5px] font-bold text-rose-500">
                    AI tools are unavailable for this resource right now.
                  </p>
                  <p className="mt-1 text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                    Upload the file manually inside the tool for now.
                  </p>
                </div>
              ) : null}

              {!payload.document ? (
                <div className="rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3">
                  <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                    This resource does not have an uploaded file for AI yet.
                  </p>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
