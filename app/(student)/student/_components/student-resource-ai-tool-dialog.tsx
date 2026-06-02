"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, RefreshCw, Sparkles, X } from "lucide-react";

import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

type ResourceAiDocumentStatus =
  | "FAILED"
  | "NOT_STARTED"
  | "PENDING"
  | "READY"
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
  const [processing, setProcessing] = useState(false);

  async function prepareResource() {
    setProcessing(true);
    setError(null);

    try {
      const response = await clientRateLimitedFetch(
        `/api/student/resources/${encodeURIComponent(resourceId)}/ai-tools`,
        { method: "POST" },
        {
          key: `resource-ai-process:${resourceId}`,
          limit: 4,
          minIntervalMs: 1000,
          windowMs: 60_000,
        },
      );
      const data = (await response.json().catch(() => null)) as {
        document?: ResourceAiToolsPayload["document"];
        error?: string;
      } | null;

      if (!response.ok || !data?.document) {
        throw new Error(data?.error ?? "Could not prepare this resource.");
      }

      setPayload((current) =>
        current ? { ...current, document: data.document ?? current.document } : current,
      );
    } catch (prepareError) {
      setError(
        prepareError instanceof Error
          ? prepareError.message
          : "Could not prepare this resource.",
      );
    } finally {
      setProcessing(false);
    }
  }

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await clientRateLimitedFetch(
          `/api/student/resources/${encodeURIComponent(resourceId)}/ai-tools`,
          { cache: "no-store" },
          {
            dedupe: true,
            key: `resource-ai-tools:${resourceId}`,
            limit: 40,
            minIntervalMs: 250,
            windowMs: 10_000,
          },
        );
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
  }, [open, resourceId]);

  if (!open || typeof document === "undefined") return null;

  const status = payload?.document?.processingStatus ?? null;
  const ready = status === "READY";
  const preparing = status === "PENDING";
  const canPrepare =
    Boolean(payload?.document) &&
    (status === "FAILED" || status === "NOT_STARTED");

  const dialog = (
    <div className="fixed inset-0 z-[90] flex items-end bg-black/45 px-3 py-4 backdrop-blur-sm sm:items-center sm:justify-center">
      <div className="w-full rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow-lg)] sm:max-w-md">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--student-border)] px-4 py-3">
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
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
          >
            <X className="h-4 w-4" strokeWidth={2.3} />
          </button>
        </div>

        <div className="px-4 py-4">
          {loading ? (
            <div className="flex items-center gap-3 rounded-xl border border-[var(--student-border)] px-3 py-3">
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
                        className="flex items-start gap-3 rounded-xl border border-[var(--student-border)] px-3 py-3 transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-surface-alt)]"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                          <Sparkles className="h-4 w-4" strokeWidth={2.3} />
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
                <div className="rounded-xl border border-[var(--student-border)] px-3 py-3">
                  <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                    No AI tool is available for this resource type yet.
                  </p>
                </div>
              ) : null}

              {preparing ? (
                <div className="rounded-xl border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-3">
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

              {status === "UNSUPPORTED" ? (
                <div className="rounded-xl border border-[var(--student-border)] px-3 py-3">
                  <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                    This file type is not supported for AI yet.
                  </p>
                </div>
              ) : null}

              {!payload.document ? (
                <div className="rounded-xl border border-[var(--student-border)] px-3 py-3">
                  <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                    This resource does not have an uploaded file for AI yet.
                  </p>
                </div>
              ) : null}

              {canPrepare ? (
                <button
                  type="button"
                  onClick={prepareResource}
                  disabled={processing}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--student-accent)] text-[12.5px] font-black text-white transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {processing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  {status === "FAILED" ? "Retry preparing" : "Prepare resource"}
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
