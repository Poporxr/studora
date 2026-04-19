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
  Info,
  MoreHorizontal,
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
import { StudentAiSummarizerProBadge } from "./student-ai-summarizer-pro-badge";
import { StudentAiSummarizerSummaryPlaceholder } from "./student-ai-summarizer-summary-placeholder";
import { StudentAiSummarizerSummaryResult } from "./student-ai-summarizer-summary-result";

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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSummarizeText = async () => {
    if (!notes.trim() || usage >= AI_SUMMARIZER_MAX_USAGE) return;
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
    navigator.clipboard.writeText(text).catch(() => {});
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
          href="/tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </Link>

        <div className="flex gap-2.5">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <div className="min-w-0">
              <StudentAiSummarizerProBadge />
              <h1 className="mt-2.5 text-[20px] font-semibold leading-tight tracking-tight text-slate-950">
                AI Note Summarizer
              </h1>
              <p className="mt-1.5 text-[13px] leading-6 text-slate-500">
                Convert long notes into concise key points you can revise in
                minutes.
              </p>
            </div>
          </div>
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-2 text-[13px] font-semibold text-slate-700 ring-1 ring-slate-200">
            Usage <span className="text-indigo-600">{usage}</span> /{" "}
            {AI_SUMMARIZER_MAX_USAGE}
          </div>
        </div>
      </div>

      <div className="flex border-b border-slate-200">
        {(["text", "pdf"] as AiSummarizerTab[]).map((currentTab) => (
          <button
            key={currentTab}
            type="button"
            onClick={() => setTab(currentTab)}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 pb-3 pt-1 text-[14px] font-semibold transition-colors ${
              tab === currentTab
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500"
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
          <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-slate-950">
                Paste your notes
              </span>
              <span className="text-[12px] text-slate-500">
                {notes.length} / {AI_SUMMARIZER_MAX_CHARS.toLocaleString()}{" "}
                characters
              </span>
            </div>

            <textarea
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value.slice(0, AI_SUMMARIZER_MAX_CHARS))
              }
              rows={8}
              placeholder="Paste your lecture notes, textbook content, or study materials here..."
              className="w-full resize-none rounded-[16px] border border-slate-200 bg-slate-50 p-4 text-[14px] leading-relaxed text-slate-700 outline-none transition focus:border-indigo-400"
            />

            <div className="mt-3.5 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNotes("");
                  setTextSummary(null);
                }}
                className="flex items-center gap-2 rounded-[14px] border border-slate-200 bg-slate-50 px-5 py-3 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <Trash2 className="h-4 w-4" strokeWidth={2} />
                Clear
              </button>
              <button
                type="button"
                onClick={handleSummarizeText}
                disabled={
                  !notes.trim() ||
                  isSummarizing ||
                  usage >= AI_SUMMARIZER_MAX_USAGE
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-indigo-600 py-3 text-[14px] font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2} />
                {isSummarizing ? "Summarizing..." : "Summarize notes"}
              </button>
            </div>
          </div>

          <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-slate-950">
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
          <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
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
                className={`mb-3.5 cursor-pointer rounded-[18px] border-[1.5px] border-dashed p-8 text-center transition-colors ${
                  isDragging
                    ? "border-indigo-400 bg-indigo-50"
                    : "border-slate-300 hover:border-indigo-300 hover:bg-slate-50"
                }`}
              >
                <div className="mx-auto mb-3.5 flex h-[52px] w-[52px] items-center justify-center rounded-[16px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                  <Upload className="h-6 w-6" strokeWidth={1.8} />
                </div>
                <p className="mb-1.5 text-[15px] font-semibold text-slate-950">
                  Drop your PDF here
                </p>
                <p className="mb-4 text-[13px] text-slate-500">
                  or click to browse from your device
                </p>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-indigo-100 bg-indigo-50 px-4 py-2 text-[13px] font-semibold text-indigo-700"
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
              <div className="mb-3.5 flex items-center gap-3 rounded-[16px] border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                  <FileText className="h-5 w-5" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-slate-950">
                    {pdfFile.name}
                  </p>
                  <p className="text-[12px] text-slate-500">
                    {(pdfFile.size / 1024 / 1024).toFixed(1)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPdfFile(null);
                    setPdfSummary(null);
                  }}
                  className="p-1.5 text-slate-500"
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
              className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-indigo-600 py-3 text-[14px] font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} />
              {isSummarizing ? "Summarizing..." : "Summarize PDF"}
            </button>
          </div>

          <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-slate-950">
                Summary result
              </span>
              <button
                type="button"
                onClick={() => handleCopy(pdfSummary)}
                className="flex items-center gap-1.5 text-[13px] font-semibold text-indigo-600"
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

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="mb-4 flex items-center gap-2.5">
          <Info className="h-[18px] w-[18px] text-indigo-600" strokeWidth={1.8} />
          <span className="text-[14px] font-semibold text-slate-950">
            Quick tips
          </span>
        </div>
        <div className="divide-y divide-slate-100 space-y-0">
          {AI_SUMMARIZER_TIPS.map(({ icon: Icon, text }, index) => (
            <div
              key={index}
              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-slate-50 text-indigo-600 ring-1 ring-slate-200">
                <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
              </div>
              <p className="pt-1 text-[13px] leading-relaxed text-slate-500">
                {text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
