"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  ArrowLeft,
  BookOpen,
  Copy,
  FileStack,
  FileText,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";

import {
  AI_SUMMARIZER_MAX_CHARS,
  AI_SUMMARIZER_MAX_USAGE,
  AI_SUMMARIZER_MIN_TEXT_CHARS,
  type AiSummarizerTab,
} from "./student-ai-summarizer-data";
import { StudentAiSummarizerHero } from "./student-ai-summarizer-hero";
import { StudentAiSummarizerTips } from "./student-ai-summarizer-tips";
import { StudentAiSummarizerTopbar } from "./student-ai-summarizer-topbar";
import {
  getTemporaryPdfStatusLabel,
  useTemporaryPdfPreparation,
} from "../shared/temporary-pdf-extraction";

type SummarizeResponse = {
  mode: "text";
  sessionId: string;
  title: string;
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  readingMinutes: number;
};

type DocumentSummaryResponse = {
  mode: "document";
  sessionId: string;
  title: string;
  overview: string;
  sections: Array<{
    heading: string;
    summary: string;
    points: string[];
  }>;
  keyConcepts: Array<{
    term: string;
    explanation: string;
  }>;
  examFocus: string[];
  revisionChecklist: string[];
  readingMinutes: number;
};

type SummaryResult = SummarizeResponse | DocumentSummaryResponse;

type ResourceSummaryContext = {
  document: {
    chunkCount: number;
    id: string;
    processingError: string | null;
    processingStatus: string;
  };
  error?: string;
  resource: {
    fileName: string;
    id: string;
    pageCount: number | null;
    title: string;
    type: string;
  };
  truncated: boolean;
};

function SummaryResultView({
  copied,
  result,
  onBack,
  onCopy,
}: {
  copied: boolean;
  result: SummaryResult;
  onBack: () => void;
  onCopy: (text: string) => void;
}) {
  if (result.mode === "document") {
    return (
      <DocumentSummaryResultView
        copied={copied}
        result={result}
        onBack={onBack}
        onCopy={onCopy}
      />
    );
  }

  const copyText = [
    result.title,
    "",
    result.summary,
    "",
    "Key points",
    ...result.keyPoints.map((point) => `- ${point}`),
    "",
    "Next steps",
    ...result.actionItems.map((item) => `- ${item}`),
  ].join("\n");

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to summarizer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => onCopy(copyText)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] px-4 text-[13px] font-semibold text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
        >
          <Copy className="h-4 w-4" strokeWidth={2} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <span className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
          AI Summary
        </span>
        <h1 className="mt-3 text-[24px] font-semibold leading-tight tracking-tight text-[var(--student-text)]">
          {result.title}
        </h1>
        <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)]">
          {result.summary}
        </p>
        <div className="mt-4 inline-flex rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2 text-[12px] font-medium text-[var(--student-text-muted)]">
          {result.readingMinutes} min review
        </div>
      </section>

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
          Key points
        </h2>
        <div className="mt-4 space-y-3">
          {result.keyPoints.map((point, index) => (
            <div
              key={point}
              className="flex gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[12px] font-semibold text-[var(--student-accent)]">
                {index + 1}
              </span>
              <p className="text-[13px] leading-6 text-[var(--student-text-muted)]">
                {point}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
          Suggested next steps
        </h2>
        <div className="mt-4 space-y-2.5">
          {result.actionItems.map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <p className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                {item}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function DocumentSummaryResultView({
  copied,
  result,
  onBack,
  onCopy,
}: {
  copied: boolean;
  result: DocumentSummaryResponse;
  onBack: () => void;
  onCopy: (text: string) => void;
}) {
  const copyText = [
    result.title,
    "",
    "Overview",
    result.overview,
    "",
    "Sections",
    ...result.sections.flatMap((section) => [
      section.heading,
      section.summary,
      ...section.points.map((point) => `- ${point}`),
      "",
    ]),
    "Key concepts",
    ...result.keyConcepts.map(
      (concept) => `- ${concept.term}: ${concept.explanation}`,
    ),
    "",
    "Exam focus",
    ...result.examFocus.map((point) => `- ${point}`),
    "",
    "Revision checklist",
    ...result.revisionChecklist.map((item) => `- ${item}`),
  ].join("\n");

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to summarizer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => onCopy(copyText)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] px-4 text-[13px] font-semibold text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
        >
          <Copy className="h-4 w-4" strokeWidth={2} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <span className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
          <FileText className="h-3.5 w-3.5" strokeWidth={2} />
          Document study guide
        </span>
        <h1 className="mt-3 text-[24px] font-semibold leading-tight tracking-tight text-[var(--student-text)]">
          {result.title}
        </h1>
        <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)]">
          {result.overview}
        </p>
        <div className="mt-4 inline-flex rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2 text-[12px] font-medium text-[var(--student-text-muted)]">
          {result.readingMinutes} min review
        </div>
      </section>

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
          Section breakdown
        </h2>
        <div className="mt-4 space-y-3">
          {result.sections.map((section) => (
            <article
              key={section.heading}
              className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5"
            >
              <h3 className="text-[13.5px] font-semibold text-[var(--student-text)]">
                {section.heading}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                {section.summary}
              </p>
              <ul className="mt-3 space-y-2">
                {section.points.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--student-accent)]" />
                    <span className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                      {point}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
          <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
            Key concepts
          </h2>
          <div className="mt-4 space-y-2.5">
            {result.keyConcepts.map((concept) => (
              <div
                key={concept.term}
                className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
              >
                <p className="text-[12.5px] font-semibold text-[var(--student-text)]">
                  {concept.term}
                </p>
                <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
                  {concept.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
          <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
            Exam focus
          </h2>
          <div className="mt-4 space-y-2.5">
            {result.examFocus.map((point, index) => (
              <div
                key={point}
                className="flex gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[12px] font-semibold text-[var(--student-accent)]">
                  {index + 1}
                </span>
                <p className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                  {point}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
          Revision checklist
        </h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {result.revisionChecklist.map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <p className="text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                {item}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function StudentAiSummarizer({
  initialResourceId,
}: {
  initialResourceId?: string | null;
}) {
  const [tab, setTab] = useState<AiSummarizerTab>("text");
  const [notes, setNotes] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryResult, setSummaryResult] = useState<SummaryResult | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [usage, setUsage] = useState(3);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [resourceContext, setResourceContext] =
    useState<ResourceSummaryContext | null>(null);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [resourceLoading, setResourceLoading] = useState(Boolean(initialResourceId));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resourceMode = Boolean(initialResourceId);
  const pdfPreparation = useTemporaryPdfPreparation("ai-note-summarizer-upload");
  const pdfFile = pdfPreparation.file;

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!initialResourceId) return;

    let cancelled = false;
    const resourceId = initialResourceId;

    async function loadResourceContext() {
      setResourceLoading(true);
      setResourceError(null);

      try {
        const response = await fetch(
          `/api/student/resources/${encodeURIComponent(
            resourceId,
          )}/ai-context?tool=note-summarizer`,
          { cache: "no-store" },
        );
        const payload = (await response.json().catch(() => null)) as
          | ResourceSummaryContext
          | null;

        if (!response.ok || !payload) {
          throw new Error(payload?.error ?? "Could not load this resource.");
        }

        if (!cancelled) {
          setResourceContext(payload);
        }
      } catch (error) {
        if (!cancelled) {
          setResourceError(
            error instanceof Error
              ? error.message
              : "Could not load this resource.",
          );
          setResourceContext(null);
        }
      } finally {
        if (!cancelled) {
          setResourceLoading(false);
        }
      }
    }

    void loadResourceContext();

    return () => {
      cancelled = true;
    };
  }, [initialResourceId]);

  const handleSummarizeText = async () => {
    if (
      (resourceMode
        ? !resourceContext
        : notes.trim().length < AI_SUMMARIZER_MIN_TEXT_CHARS) ||
      usage >= AI_SUMMARIZER_MAX_USAGE ||
      isSummarizing
    ) {
      return;
    }
    setIsSummarizing(true);
    setSummaryError(null);

    try {
      const response = await fetch("/api/student/tools/ai-note-summarizer/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(resourceMode && initialResourceId
            ? { resourceId: initialResourceId }
            : !resourceMode && tab === "pdf" && pdfPreparation.sessionId
              ? { sessionId: pdfPreparation.sessionId }
              : { input: notes.trim() }),
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (SummaryResult & { error?: string })
        | null;

      if (!response.ok || !payload) {
        throw new Error(payload?.error || "Could not summarize notes.");
      }

      setSummaryResult(payload);
      setUsage((current) => current + 1);
    } catch (error) {
      setSummaryError(
        error instanceof Error
          ? error.message
          : "Could not summarize notes. Try again.",
      );
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleSummarizePdf = async () => {
    if (!pdfPreparation.text || usage >= AI_SUMMARIZER_MAX_USAGE) return;
    setIsSummarizing(true);
    setSummaryError(null);

    try {
      const response = await fetch("/api/student/tools/ai-note-summarizer/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentMode: true,
          input: pdfPreparation.text.slice(0, AI_SUMMARIZER_MAX_CHARS),
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (SummaryResult & { error?: string })
        | null;

      if (!response.ok || !payload) {
        throw new Error(payload?.error || "Could not summarize this PDF.");
      }

      setSummaryResult(payload);
      setUsage((current) => current + 1);
    } catch (error) {
      setSummaryError(
        error instanceof Error
          ? error.message
          : "Could not summarize this PDF. Try again.",
      );
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleCopy = (text: string | null) => {
    if (!text) return;
    navigator.clipboard.writeText(text).catch(() => { });
    setCopied(true);
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
    }
    copyTimeoutRef.current = setTimeout(() => setCopied(false), 1500);
  };

  const handleFile = (file: File) => {
    void pdfPreparation.prepare(file);
  };

  if (summaryResult) {
    return (
      <SummaryResultView
        copied={copied}
        result={summaryResult}
        onBack={() => setSummaryResult(null)}
        onCopy={handleCopy}
      />
    );
  }

  return (
    <div className="space-y-6">
      <StudentAiSummarizerTopbar
        showMoreMenu={showMoreMenu}
        onToggleMoreMenu={() => setShowMoreMenu((value) => !value)}
        onReset={() => {
          setNotes("");
          pdfPreparation.clear();
          setSummaryResult(null);
          setSummaryError(null);
          setShowMoreMenu(false);
        }}
      />

      <StudentAiSummarizerHero usage={usage} />

      {resourceMode ? (
        <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <span className="text-[14px] font-semibold text-[var(--student-text)]">
              Selected resource
            </span>
            <Link
              href="/student/tools/ai-note-summarizer"
              className="text-[13px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)]"
            >
              Remove
            </Link>
          </div>

          {resourceLoading ? (
            <div className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--student-accent)]" />
              <p className="text-[13px] font-semibold text-[var(--student-text-muted)]">
                Loading resource...
              </p>
            </div>
          ) : null}

          {!resourceLoading && resourceError ? (
            <div className="rounded-[14px] border border-rose-500/20 bg-rose-500/10 px-3 py-3">
              <p className="text-[13px] font-bold text-rose-500">
                {resourceError}
              </p>
              <p className="mt-1 text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                Open the summarizer normally and paste the content manually for now.
              </p>
            </div>
          ) : null}

          {!resourceLoading && resourceContext ? (
            <div className="flex items-start gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                <BookOpen className="h-5 w-5" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-[var(--student-text)]">
                  {resourceContext.resource.title}
                </p>
                <p className="mt-1 text-[12px] text-[var(--student-text-muted)]">
                  {resourceContext.resource.pageCount
                    ? `${resourceContext.resource.pageCount} pages`
                    : "Prepared resource"}{" "}
                  {resourceContext.resource.fileName
                    ? `- ${resourceContext.resource.fileName}`
                    : ""}
                </p>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleSummarizeText}
            disabled={
              !resourceContext ||
              resourceLoading ||
              isSummarizing ||
              usage >= AI_SUMMARIZER_MAX_USAGE
            }
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-[10px] bg-slate-950 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
          >
            <Sparkles className="h-4 w-4" strokeWidth={2} />
            {isSummarizing ? "Summarizing..." : "Summarize resource"}
          </button>
          {summaryError ? (
            <p className="mt-3 rounded-[13px] border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
              {summaryError}
            </p>
          ) : null}
        </section>
      ) : (
        <>
          <div className="flex border-b border-[var(--student-border)]">
        {(["text", "pdf"] as AiSummarizerTab[]).map((currentTab) => (
          <button
            key={currentTab}
            type="button"
            onClick={() => setTab(currentTab)}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 pb-3 pt-1 text-[14px] font-semibold transition-colors ${tab === currentTab
                ? "border-[var(--student-accent)] text-[var(--student-accent)]"
                : "border-transparent text-[var(--student-text-muted)]"
              }`}
          >
            {currentTab === "text" ? (
              <AlignLeft className="h-4 w-4" strokeWidth={2} />
            ) : (
              <FileText className="h-4 w-4" strokeWidth={2} />
            )}
            {currentTab === "text" ? "Text" : "Upload PDF"}
          </button>
        ))}
          </div>

          {tab === "text" && (
        <>
          <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-[var(--student-text)]">
                Paste your notes
              </span>
              <span className="text-[12px] text-[var(--student-text-muted)]">
                Min {AI_SUMMARIZER_MIN_TEXT_CHARS} chars - {notes.length} /{" "}
                {AI_SUMMARIZER_MAX_CHARS.toLocaleString()} characters
              </span>
            </div>

            <textarea
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value.slice(0, AI_SUMMARIZER_MAX_CHARS))
              }
              rows={8}
              placeholder="Paste your lecture notes, textbook content, or study materials here..."
              className="w-full resize-none rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-4 text-[14px] leading-relaxed text-[var(--student-text-muted)] outline-none transition focus:border-[var(--student-accent-border)]"
            />

            <div className="mt-3.5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNotes("");
                  setSummaryResult(null);
                }}
                className="flex items-center gap-2 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-5 py-3 text-[14px] font-semibold text-[var(--student-text-muted)] transition hover:bg-[var(--student-border)]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={2} />
                Clear
              </button>
              <button
                type="button"
                onClick={handleSummarizeText}
                disabled={
                  notes.trim().length < AI_SUMMARIZER_MIN_TEXT_CHARS ||
                  isSummarizing ||
                  usage >= AI_SUMMARIZER_MAX_USAGE
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-[10px] bg-slate-950 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2} />
                {isSummarizing ? "Summarizing..." : "Summarize notes"}
              </button>
            </div>
            {summaryError && tab === "text" ? (
              <p className="mt-3 rounded-[13px] border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                {summaryError}
              </p>
            ) : null}
          </div>
        </>
          )}

          {tab === "pdf" && (
        <>
          <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
            {!pdfFile ? (
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  const file = event.dataTransfer.files[0];
                  if (file) handleFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`mb-3.5 cursor-pointer rounded-[18px] border-[1.5px] border-dashed p-8 text-center transition-colors ${isDragging
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                    : "border-[var(--student-border-strong)] hover:border-[var(--student-accent-border)] hover:bg-[var(--student-surface-alt)]"
                  }`}
              >
                <div className="mx-auto mb-3.5 flex h-[52px] w-[52px] items-center justify-center rounded-[16px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  <Upload className="h-6 w-6" strokeWidth={2.05} />
                </div>
                <p className="mb-1.5 text-[15px] font-semibold text-[var(--student-text)]">
                  Drop your PDF here
                </p>
                <p className="mb-4 text-[13px] text-[var(--student-text-muted)]">
                  or click to browse from your device
                </p>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-4 py-2 text-[13px] font-semibold text-[var(--student-accent)]"
                  onClick={(event) => {
                    event.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  <FileStack className="h-3.5 w-3.5" strokeWidth={2} />
                  Choose PDF
                </button>
              </div>
            ) : (
              <div className="mb-3.5 flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  <FileText className="h-5 w-5" strokeWidth={2.1} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-[var(--student-text)]">
                    {pdfFile.name}
                  </p>
                  <p className="text-[12px] text-[var(--student-text-muted)]">
                    {pdfPreparation.status === "idle"
                      ? `${(pdfFile.size / 1024 / 1024).toFixed(1)} MB`
                      : getTemporaryPdfStatusLabel(pdfPreparation.status)}
                  </p>
                </div>
                {pdfPreparation.isProcessing ? (
                  <div
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: `conic-gradient(var(--student-accent) ${pdfPreparation.progress * 3.6}deg, rgba(148,163,184,0.22) 0deg)`,
                    }}
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--student-surface)] text-[10px] font-black text-[var(--student-accent)]">
                      {Math.round(pdfPreparation.progress)}
                    </span>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    pdfPreparation.clear();
                    setSummaryResult(null);
                  }}
                  disabled={pdfPreparation.isProcessing}
                  className="p-1.5 text-[var(--student-text-muted)]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(event) => {
                if (event.target.files?.[0]) handleFile(event.target.files[0]);
                event.currentTarget.value = "";
              }}
            />

            <button
              type="button"
              onClick={handleSummarizePdf}
              disabled={
                !pdfPreparation.text ||
                pdfPreparation.isProcessing ||
                isSummarizing ||
                usage >= AI_SUMMARIZER_MAX_USAGE
              }
              className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-slate-950 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} />
              {pdfPreparation.isProcessing
                ? "Preparing PDF..."
                : isSummarizing
                  ? "Summarizing..."
                  : "Summarize PDF"}
            </button>
            {(summaryError || pdfPreparation.error) && tab === "pdf" ? (
              <p className="mt-3 rounded-[13px] border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] font-medium text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
                {summaryError || pdfPreparation.error}
              </p>
            ) : null}
          </div>
        </>
          )}
        </>
      )}

      <StudentAiSummarizerTips />
    </div>
  );
}
