"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  MoreHorizontal,
  Paperclip,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

const MAX_USAGE = 10;

type ChatMessage = { role: "user" | "ai"; text: string };

const SUGGESTED_QUESTIONS = [
  "Summarize this PDF",
  "Explain key concepts",
  "Important formulas",
  "Create quiz",
  "Find examples",
  "What is a linked list?",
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
      </div>
      <div className="relative flex flex-col gap-4">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[18px] border border-violet-200/70 bg-[linear-gradient(180deg,#ede9fe_0%,#8b5cf6_100%)] shadow-[0_12px_24px_rgba(124,58,237,0.18)] sm:h-16 sm:w-16 sm:rounded-[20px] lg:h-[72px] lg:w-[72px]">
            <Sparkles className="h-6 w-6 text-white sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
          </div>
          <div className="min-w-0">
            <ProBadge />
            <h1 className="mt-2 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[22px] lg:text-[24px]">
              PDF Chat
            </h1>
            <p className="mt-1.5 max-w-[34rem] text-[13px] leading-5 text-slate-500 sm:text-[14px] sm:leading-6 lg:text-[15px]">
              Upload a PDF, then ask questions and get focused study answers.
            </p>
          </div>
        </div>
        <div className="inline-flex w-full items-center justify-between rounded-[16px] border border-slate-200 bg-white/80 px-3.5 py-2.5 text-[13px] font-semibold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:w-auto sm:min-w-[170px] sm:justify-start sm:rounded-full sm:bg-slate-50">
          <span className="text-slate-500">Usage</span>
          <span className="ml-2 text-slate-900">
            <span className="text-indigo-600">{usage}</span> / {MAX_USAGE}
          </span>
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
        <span className="text-[12px] text-slate-400">PDF only</span>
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
            if (nextFile) onFileSelect(nextFile);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-[1.5px] border-dashed px-6 py-10 text-center transition-colors ${
            isDragging
              ? "border-indigo-400 bg-indigo-50"
              : "border-[#e2e8f0] bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40"
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] border border-indigo-100 bg-indigo-50">
            <Upload className="h-7 w-7 text-indigo-600" strokeWidth={1.8} />
          </div>
          <p className="mb-1 text-[15px] font-semibold text-slate-900">
            Drag and drop your PDF here
          </p>
          <p className="mb-5 text-[13px] text-slate-400">PDF only, max 50MB</p>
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
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-indigo-100 bg-indigo-50">
            <FileText className="h-5 w-5 text-indigo-600" strokeWidth={2} />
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
          if (event.target.files?.[0]) onFileSelect(event.target.files[0]);
        }}
      />
    </div>
  );
}

function StartChatSection({
  canStart,
  onStart,
}: {
  canStart: boolean;
  onStart: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onStart}
      disabled={!canStart}
      className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-indigo-600 px-5 py-3.5 text-[15px] font-bold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
      Start Chat
    </button>
  );
}

function ChatSessionView({
  question,
  messages,
  isSending,
  usage,
  onQuestionChange,
  onSend,
  onBack,
  onClearChat,
}: {
  question: string;
  messages: ChatMessage[];
  isSending: boolean;
  usage: number;
  onQuestionChange: (value: string) => void;
  onSend: (text?: string) => void;
  onBack: () => void;
  onClearChat: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div className="fixed inset-x-0 top-0 z-40 flex h-dvh flex-col overflow-hidden bg-[var(--student-shell)] md:top-16 md:h-[calc(100dvh-4rem)] lg:left-[280px]">
      <header className="z-10 flex shrink-0 items-center justify-between gap-3 border-b border-[#e2e8f0] bg-white px-4 py-2.5 shadow-[0_4px_14px_rgba(15,23,42,0.04)]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to PDF chat setup"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold text-slate-950">AI PDF Chat</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              Ask questions from your uploaded PDF
            </p>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label="More chat options"
            aria-expanded={showMenu}
            onClick={() => setShowMenu((current) => !current)}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition ${
              showMenu
                ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                : "border-[#e2e8f0] bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
            }`}
          >
            <MoreHorizontal className="h-4.5 w-4.5" strokeWidth={2} />
          </button>

          {showMenu ? (
            <div className="absolute right-0 top-12 z-30 w-[200px] overflow-hidden rounded-[16px] border border-[#e2e8f0] bg-white p-1.5 shadow-[0_14px_34px_rgba(15,23,42,0.14)]">
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Save chat
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearChat();
                  setShowMenu(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-medium text-slate-500 transition hover:bg-slate-50"
              >
                Clear messages
              </button>
              <button
                type="button"
                onClick={() => {
                  onBack();
                  setShowMenu(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-medium text-slate-500 transition hover:bg-slate-50"
              >
                Change PDF
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="mx-auto w-full max-w-[960px] space-y-4">
          {messages.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center px-4 py-8 text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                <Sparkles className="h-7 w-7" strokeWidth={2} />
              </div>
              <h1 className="text-[22px] font-bold tracking-tight text-slate-950">
                Hi! I&apos;m your PDF assistant
              </h1>
              <p className="mt-3 max-w-[30rem] text-[14px] leading-7 text-slate-500">
                Ask me anything about your document. I can summarize, explain key
                points, and help you find important information.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.role === "ai" ? (
                    <div className="mr-2 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50">
                      <Sparkles className="h-4 w-4 text-indigo-600" strokeWidth={2} />
                    </div>
                  ) : null}
                  <div
                    className={`max-w-[84%] rounded-[16px] px-4 py-3 text-[13px] leading-relaxed ${
                      message.role === "user"
                        ? "rounded-br-[5px] bg-indigo-600 text-white"
                        : "rounded-bl-[5px] border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_4px_14px_rgba(15,23,42,0.04)]"
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}
              {isSending ? (
                <div className="flex justify-start">
                  <div className="mr-2 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50">
                    <Sparkles className="h-4 w-4 text-indigo-600" strokeWidth={2} />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-[16px] rounded-bl-[5px] border border-[#e2e8f0] bg-white px-4 py-3 shadow-[0_4px_14px_rgba(15,23,42,0.04)]">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-300 [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-300 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-300 [animation-delay:300ms]" />
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </main>

      <div className="shrink-0 border-t border-[#e2e8f0] bg-[var(--student-shell)]/95 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] pt-2.5 backdrop-blur-xl">
        <div className="mx-auto max-w-[960px] space-y-2">
          <div>
            <p className="mb-2 text-[12px] font-bold text-indigo-600">Try asking</p>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {SUGGESTED_QUESTIONS.map((suggestedQuestion) => (
                <button
                  key={suggestedQuestion}
                  type="button"
                  onClick={() => onSend(suggestedQuestion)}
                  disabled={isSending || usage >= MAX_USAGE}
                  className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-[12px] font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50 md:px-3 md:py-1.5"
                >
                  {suggestedQuestion}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-2.5 rounded-[28px] border border-[#e2e8f0] bg-white px-3.5 py-2 shadow-[0_10px_28px_rgba(15,23,42,0.10)] transition-colors focus-within:border-indigo-400 md:py-1.5">
            <Paperclip className="mb-2 h-[17px] w-[17px] shrink-0 text-slate-400" strokeWidth={2} />
            <textarea
              value={question}
              onChange={(event) => onQuestionChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  onSend();
                }
              }}
              placeholder="Ask anything about your PDF..."
              rows={1}
              className="max-h-24 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[14px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 md:min-h-8"
            />
            <button
              type="button"
              onClick={() => onSend()}
              disabled={!question.trim() || isSending || usage >= MAX_USAGE}
              className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-[0_6px_14px_rgba(79,70,229,0.28)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentPdfChatWorkspace({
  onStandaloneChange,
}: {
  onStandaloneChange?: (active: boolean) => void;
}) {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usage, setUsage] = useState(2);
  const [chatStarted, setChatStarted] = useState(false);

  const canStart = Boolean(pdfFile);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("student-mobile-nav-visibility", {
        detail: { hidden: chatStarted },
      }),
    );
    onStandaloneChange?.(chatStarted);

    return () => {
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", {
          detail: { hidden: false },
        }),
      );
      onStandaloneChange?.(false);
    };
  }, [chatStarted, onStandaloneChange]);

  const handleFile = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

  const handleSend = async (text?: string) => {
    const nextQuestion = (text ?? question).trim();
    if (!nextQuestion || usage >= MAX_USAGE) return;

    setMessages((current) => [...current, { role: "user", text: nextQuestion }]);
    setQuestion("");
    setIsSending(true);

    await new Promise((resolve) => setTimeout(resolve, 900));

    setMessages((current) => [
      ...current,
      {
        role: "ai",
        text: `Based on your PDF, here is what I found about "${nextQuestion}": the document explains the core idea, gives supporting details, and can be broken into exam-ready points for revision.`,
      },
    ]);
    setUsage((current) => current + 1);
    setIsSending(false);
  };

  if (chatStarted) {
    return (
      <ChatSessionView
        question={question}
        messages={messages}
        isSending={isSending}
        usage={usage}
        onQuestionChange={setQuestion}
        onSend={handleSend}
        onBack={() => setChatStarted(false)}
        onClearChat={() => {
          setMessages([]);
          setQuestion("");
        }}
      />
    );
  }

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
      <StartChatSection
        canStart={canStart}
        onStart={() => {
          if (!canStart) return;
          setChatStarted(true);
        }}
      />
    </>
  );
}
