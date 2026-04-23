"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Lock,
  Paperclip,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

const MAX_USAGE = 10;

const SUGGESTED_QUESTIONS = [
  "What is a linked list?",
  "Explain stacks with example",
  "Give me a summary",
  "What are queues used for?",
];

const TIPS = [
  "Ask specific questions for more precise answers.",
  "Request page references to find info fast.",
  "Ask for summaries to get a quick overview.",
];

function ProBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-indigo-600 ring-1 ring-indigo-200">
      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
      Pro Tool
    </span>
  );
}

function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(79,70,229,0.3)]">
      {n}
    </span>
  );
}

function PdfChatHero({ usage }: { usage: number }) {
  const usagePercent = Math.min((usage / MAX_USAGE) * 100, 100);

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] sm:rounded-[28px] sm:p-5 lg:p-6">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-10 top-0 h-28 w-28 rounded-full bg-violet-200/40 blur-3xl" />
        <div className="absolute -left-10 bottom-0 h-28 w-28 rounded-full bg-indigo-100/80 blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-white/80" />
      </div>

      <div className="relative flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[18px] border border-violet-200/70 bg-[linear-gradient(180deg,#ede9fe_0%,#8b5cf6_100%)] shadow-[0_12px_24px_rgba(124,58,237,0.18)] sm:h-16 sm:w-16 sm:rounded-[20px] lg:h-[72px] lg:w-[72px]">
              <svg
                className="h-6 w-6 text-white sm:h-7 sm:w-7 lg:h-8 lg:w-8"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>

            <div className="min-w-0">
              <ProBadge />

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <h1 className="text-[19px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[22px] lg:text-[24px]">
                  PDF Chat
                </h1>
              </div>

              <p className="mt-1.5 max-w-[34rem] text-[13px] leading-5 text-slate-500 sm:text-[14px] sm:leading-6 lg:text-[15px]">
                Chat with your PDFs, ask focused questions, and get clear
                answers with study-friendly context.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-full items-center justify-between rounded-[16px] border border-slate-200 bg-white/80 px-3.5 py-2.5 text-[13px] font-semibold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:w-auto sm:min-w-[170px] sm:justify-start sm:rounded-full sm:bg-slate-50">
            <span className="text-slate-500">Usage</span>
            <span className="ml-2 text-slate-900">
              <span className="text-indigo-600">{usage}</span> / {MAX_USAGE}
            </span>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
            <span>Usage Progress</span>
            <span>{Math.round(usagePercent)}%</span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/80">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#8b5cf6_0%,#6366f1_60%,#38bdf8_100%)] transition-all duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function PdfUploadSection({
  pdfFile,
  isDragging,
  onDragChange,
  onFileSelect,
  onFileClear,
}: {
  pdfFile: File | null;
  isDragging: boolean;
  onDragChange: (value: boolean) => void;
  onFileSelect: (file: File) => void;
  onFileClear: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <StepBadge n={1} />
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Upload your PDF
          </h2>
        </div>
        <span className="text-[12px] text-slate-400">Max 50MB · PDF only</span>
      </div>

      {!pdfFile ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            onDragChange(true);
          }}
          onDragLeave={() => onDragChange(false)}
          onDrop={(event) => {
            event.preventDefault();
            onDragChange(false);
            const nextFile = event.dataTransfer.files[0];
            if (nextFile) {
              onFileSelect(nextFile);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-[1.5px] border-dashed px-6 py-10 text-center transition-colors ${
            isDragging
              ? "border-indigo-400 bg-indigo-50"
              : "border-[#e2e8f0] bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40"
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] border border-indigo-100 bg-[linear-gradient(180deg,#eef2ff_0%,#e0e7ff_100%)] shadow-[0_8px_18px_rgba(79,70,229,0.12)]">
            <svg
              className="h-7 w-7 text-indigo-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="12" y1="18" x2="12" y2="12" />
              <line x1="9" y1="15" x2="15" y2="15" />
            </svg>
          </div>
          <p className="mb-1 text-[15px] font-semibold text-slate-900">
            Drag &amp; drop your PDF here
          </p>
          <p className="mb-5 text-[13px] text-slate-400">or</p>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_8px_18px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
          >
            <Upload className="h-4 w-4" strokeWidth={2} />
            Choose File
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-indigo-100 bg-[linear-gradient(180deg,#eef2ff_0%,#e0e7ff_100%)]">
            <svg
              className="h-5 w-5 text-indigo-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-slate-900">
              {pdfFile.name}
            </p>
            <p className="text-[12px] text-slate-400">
              {(pdfFile.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" strokeWidth={2} />
          <button
            type="button"
            onClick={onFileClear}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-400 transition-colors hover:text-slate-600"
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
          if (event.target.files?.[0]) {
            onFileSelect(event.target.files[0]);
          }
        }}
      />
    </div>
  );
}

function PdfChatSection({
  pdfFile,
  usage,
  question,
  setQuestion,
  messages,
  isSending,
  showTips,
  onToggleTips,
  onSend,
}: {
  pdfFile: File | null;
  usage: number;
  question: string;
  setQuestion: (value: string) => void;
  messages: { role: "user" | "ai"; text: string }[];
  isSending: boolean;
  showTips: boolean;
  onToggleTips: () => void;
  onSend: (text?: string) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <StepBadge n={2} />
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Ask anything
          </h2>
        </div>
        <button
          type="button"
          onClick={onToggleTips}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-indigo-600 transition hover:text-indigo-700"
        >
          <Lightbulb className="h-3.5 w-3.5" strokeWidth={2} />
          Tips
        </button>
      </div>

      {showTips ? (
        <div className="mb-4 space-y-2 rounded-[14px] border border-indigo-100 bg-indigo-50 p-4">
          {TIPS.map((tip, index) => (
            <div key={index} className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0 font-bold text-indigo-400">•</span>
              <p className="text-[13px] leading-relaxed text-indigo-700">{tip}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-2">
        {SUGGESTED_QUESTIONS.map((suggestedQuestion) => (
          <button
            key={suggestedQuestion}
            type="button"
            disabled={!pdfFile}
            onClick={() => onSend(suggestedQuestion)}
            className="rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-3 py-2.5 text-left text-[13px] font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {suggestedQuestion}
          </button>
        ))}
      </div>

      {messages.length > 0 ? (
        <div className="mb-4 max-h-[280px] space-y-3 overflow-y-auto pr-1">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {message.role === "ai" ? (
                <div className="mr-2 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-indigo-100 bg-[linear-gradient(180deg,#eef2ff_0%,#e0e7ff_100%)]">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" strokeWidth={2} />
                </div>
              ) : null}
              <div
                className={`max-w-[82%] rounded-[14px] px-4 py-3 text-[13px] leading-relaxed ${
                  message.role === "user"
                    ? "rounded-br-[4px] bg-indigo-600 text-white"
                    : "rounded-bl-[4px] border border-[#e2e8f0] bg-slate-50 text-slate-700"
                }`}
              >
                {message.text}
              </div>
            </div>
          ))}
          {isSending ? (
            <div className="flex justify-start">
              <div className="mr-2 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-indigo-100 bg-[linear-gradient(180deg,#eef2ff_0%,#e0e7ff_100%)]">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" strokeWidth={2} />
              </div>
              <div className="flex items-center gap-1.5 rounded-[14px] rounded-bl-[4px] border border-[#e2e8f0] bg-slate-50 px-4 py-3">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-300 [animation-delay:0ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-300 [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-300 [animation-delay:300ms]" />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-end gap-2.5 rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 transition-colors focus-within:border-indigo-400 focus-within:bg-white">
        <button
          type="button"
          aria-label="Attach file"
          className="mb-0.5 shrink-0 text-slate-400 transition-colors hover:text-indigo-600"
        >
          <Paperclip className="h-[18px] w-[18px]" strokeWidth={2} />
        </button>
        <textarea
          ref={textareaRef}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder="Ask a question about your PDF..."
          rows={2}
          disabled={!pdfFile}
          className="flex-1 resize-none bg-transparent text-[14px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={() => onSend()}
          disabled={!question.trim() || !pdfFile || isSending || usage >= MAX_USAGE}
          className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-[0_6px_14px_rgba(79,70,229,0.28)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

export function StudentPdfChatWorkspace() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [usage, setUsage] = useState(2);
  const [showTips, setShowTips] = useState(false);

  const handleFile = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

  const handleSend = async (text?: string) => {
    const nextQuestion = (text ?? question).trim();
    if (!nextQuestion || !pdfFile || usage >= MAX_USAGE) return;

    setMessages((current) => [...current, { role: "user", text: nextQuestion }]);
    setQuestion("");
    setIsSending(true);

    await new Promise((resolve) => setTimeout(resolve, 1400));

    setMessages((current) => [
      ...current,
      {
        role: "ai",
        text: `Based on your document, here's what I found about "${nextQuestion}": The document covers this topic on pages 12-18. Key points include core definitions, practical examples, and implementation patterns relevant to your question.`,
      },
    ]);
    setUsage((current) => current + 1);
    setIsSending(false);
  };

  return (
    <>
      <PdfChatHero usage={usage} />
      <PdfUploadSection
        pdfFile={pdfFile}
        isDragging={isDragging}
        onDragChange={setIsDragging}
        onFileSelect={handleFile}
        onFileClear={() => setPdfFile(null)}
      />
      <PdfChatSection
        pdfFile={pdfFile}
        usage={usage}
        question={question}
        setQuestion={setQuestion}
        messages={messages}
        isSending={isSending}
        showTips={showTips}
        onToggleTips={() => setShowTips((current) => !current)}
        onSend={handleSend}
      />
      <div className="rounded-[24px] border border-indigo-100 bg-[linear-gradient(180deg,#eef2ff_0%,#e0e7ff_100%)] px-5 py-4 shadow-[0_10px_24px_rgba(79,70,229,0.08)]">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 ring-1 ring-indigo-200">
            <Sparkles className="h-5 w-5 text-indigo-600" strokeWidth={1.8} />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-slate-900">Powered by AI</p>
            <p className="text-[13px] leading-5 text-slate-500">
              Get accurate answers with page references.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
