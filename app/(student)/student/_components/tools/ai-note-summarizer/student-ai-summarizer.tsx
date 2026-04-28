"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlignLeft,
  ArrowLeft,
  Bookmark,
  Copy,
  FileStack,
  FileText,
  History,
  Info,
  MoreHorizontal,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import {
  AI_SUMMARIZER_MAX_CHARS,
  AI_SUMMARIZER_MAX_USAGE,
  AI_SUMMARIZER_TIPS,
  type AiSummarizerTab,
  buildPdfSummary,
  buildTextSummary,
} from "./student-ai-summarizer-data";
import { StudentAiSummarizerProBadge } from "../shared/student-ai-summarizer-pro-badge";
import { StudentAiSummarizerSummaryPlaceholder } from "./student-ai-summarizer-summary-placeholder";
import { StudentAiSummarizerSummaryResult } from "./student-ai-summarizer-summary-result";

const MIN_TEXT_CHARS = 80;

export function StudentAiSummarizer() {
  const [tab, setTab] = useState<AiSummarizerTab>("text");
  const [notes, setNotes] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [textSummary, setTextSummary] = useState<string | null>(null);
  const [pdfSummary, setPdfSummary] = useState<string | null>(null);
  const [usage, setUsage] = useState(3);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSummarizeText = async () => {
    if (notes.trim().length < MIN_TEXT_CHARS || usage >= AI_SUMMARIZER_MAX_USAGE) {
      return;
    }
    setIsSummarizing(true);
    await new Promise((resolve) => setTimeout(resolve, 1800));
    setTextSummary(buildTextSummary(notes));
    setUsage((current) => current + 1);
    setIsSummarizing(false);
  };

  const handleSummarizePdf = async () => {
    if (!pdfFile || usage >= AI_SUMMARIZER_MAX_USAGE) return;
    setIsSummarizing(true);
    await new Promise((resolve) => setTimeout(resolve, 1800));
    setPdfSummary(buildPdfSummary());
    setUsage((current) => current + 1);
    setIsSummarizing(false);
  };

  const handleCopy = (text: string | null) => {
    if (!text) return;
    navigator.clipboard.writeText(text).catch(() => { });
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleFile = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/student/tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </Link>

        <div className="flex gap-2.5">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
          <div className="relative">
            <button
              type="button"
              aria-label="Open summarizer options"
              aria-expanded={showMoreMenu}
              onClick={() => setShowMoreMenu((value) => !value)}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                showMoreMenu
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
              }`}
            >
              <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
            </button>

            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[210px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_18px_42px_rgba(15,23,42,0.14)]">
                <Link
                  href="/student/tools/ai-note-summarizer/history"
                  className="flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <History className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                  History
                </Link>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <Bookmark className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                  Saved summaries
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNotes("");
                    setPdfFile(null);
                    setTextSummary(null);
                    setPdfSummary(null);
                    setShowMoreMenu(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  Reset workspace
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <div className="min-w-0">
              <StudentAiSummarizerProBadge />
              <h1 className="mt-2.5 text-[20px] font-semibold leading-tight tracking-tight text-[var(--student-text)]">
                AI Note Summarizer
              </h1>
              <p className="mt-1.5 text-[13px] leading-6 text-[var(--student-text-muted)]">
                Convert long notes into concise key points you can revise in
                minutes.
              </p>
            </div>
          </div>
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--student-surface-alt)] px-3.5 py-2 text-[13px] font-semibold text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
            Usage <span className="text-[var(--student-accent)]">{usage}</span> /{" "}
            {AI_SUMMARIZER_MAX_USAGE}
          </div>
        </div>
      </div>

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
                Min {MIN_TEXT_CHARS} · {notes.length} /{" "}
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
              className="w-full resize-none rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-4 text-[14px] leading-relaxed text-[var(--student-text-muted)] outline-none transition focus:border-indigo-400"
            />

            <div className="mt-3.5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNotes("");
                  setTextSummary(null);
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
                  notes.trim().length < MIN_TEXT_CHARS ||
                  isSummarizing ||
                  usage >= AI_SUMMARIZER_MAX_USAGE
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] py-3 text-[14px] font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2} />
                {isSummarizing ? "Summarizing..." : "Summarize notes"}
              </button>
            </div>
          </div>

          <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-[var(--student-text)]">
                Summary result
              </span>
              <button
                type="button"
                onClick={() => handleCopy(textSummary)}
                className="flex items-center gap-1.5 text-[13px] font-semibold"
                style={{ color: copied ? "#059669" : "#4f46e5" }}
              >
                <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            {textSummary ? (
              <StudentAiSummarizerSummaryResult content={textSummary} />
            ) : (
              <StudentAiSummarizerSummaryPlaceholder />
            )}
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
                    ? "border-indigo-400 bg-[var(--student-accent-soft)]"
                    : "border-[var(--student-border-strong)] hover:border-indigo-300 hover:bg-[var(--student-surface-alt)]"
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
                    {(pdfFile.size / 1024 / 1024).toFixed(1)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPdfFile(null);
                    setPdfSummary(null);
                  }}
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
              }}
            />

            <button
              type="button"
              onClick={handleSummarizePdf}
              disabled={
                !pdfFile || isSummarizing || usage >= AI_SUMMARIZER_MAX_USAGE
              }
              className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] py-3 text-[14px] font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} />
              {isSummarizing ? "Summarizing..." : "Summarize PDF"}
            </button>
          </div>

          <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-[var(--student-text)]">
                Summary result
              </span>
              <button
                type="button"
                onClick={() => handleCopy(pdfSummary)}
                className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--student-accent)]"
              >
                <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                Copy
              </button>
            </div>
            {pdfSummary ? (
              <StudentAiSummarizerSummaryResult content={pdfSummary} />
            ) : (
              <StudentAiSummarizerSummaryPlaceholder />
            )}
          </div>
        </>
      )}

      <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)]">
        <div className="mb-4 flex items-center gap-2.5">
          <Info className="h-[18px] w-[18px] text-[var(--student-accent)] dark:text-indigo-300" strokeWidth={2.05} />
          <span className="text-[14px] font-semibold text-[var(--student-text)]">
            Quick tips
          </span>
        </div>
        <div className="divide-y divide-[var(--student-border)] space-y-0">
          {AI_SUMMARIZER_TIPS.map(({ icon: Icon, text }, index) => (
            <div
              key={index}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--student-surface-alt)] text-[var(--student-accent)] ring-1 ring-[var(--student-border)]">
                <Icon className="h-[15px] w-[15px]" strokeWidth={2.15} />
              </div>
              <p className="pt-1 text-[13px] leading-relaxed text-[var(--student-text-muted)]">
                {text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
