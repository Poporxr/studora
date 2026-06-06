"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Globe,
  MapPin,
  MoreHorizontal,
  Paperclip,
  RefreshCw,
  Square,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { MAX_USAGE, SUGGESTED_QUESTIONS } from "./student-pdf-chat-constants";
import { StudentPdfChatMarkdown } from "./student-pdf-chat-markdown";
import type { ChatMessage } from "./student-pdf-chat-types";

export function ChatSessionView({
  backLabel = "Back to PDF chat setup",
  question,
  messages,
  menuBackLabel = "Change PDF",
  subtitle = "Ask questions from your uploaded PDF",
  title = "AI PDF Chat",
  isSending,
  usage,
  onQuestionChange,
  onSend,
  onBack,
  onClearChat,
  onStopStreaming,
}: {
  backLabel?: string;
  question: string;
  messages: ChatMessage[];
  menuBackLabel?: string;
  subtitle?: string;
  title?: string;
  isSending: boolean;
  usage: number;
  onQuestionChange: (value: string) => void;
  onSend: (text?: string) => void;
  onBack: () => void;
  onClearChat: () => void;
  onStopStreaming?: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasStreamingMessage = messages.some((message) => message.streaming);
  const latestMessageLength = messages[messages.length - 1]?.text.length ?? 0;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [latestMessageLength, messages.length, isSending]);

  const copyMessage = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1400);
    } catch {
      setCopiedIndex(null);
    }
  };

  return (
    <div className="fixed inset-x-0 top-0 z-40 flex h-dvh flex-col overflow-hidden bg-[#f5f5f5] text-[var(--student-text)] dark:bg-[#0d0d0d] md:left-[96px] lg:left-[264px]">
      {/* Header */}
      <header className="z-10 flex h-[52px] shrink-0 items-center justify-between px-4 md:h-[56px]">
        {/* Back */}
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-slate-400 transition hover:bg-black/5 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.07] dark:hover:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
        </button>

        <div className="mx-3 min-w-0 flex-1 text-center">
          <p className="truncate text-[13px] font-black text-slate-950 dark:text-slate-100 md:text-[14px]">
            {title}
          </p>
          <p className="mx-auto mt-0.5 max-w-[360px] truncate text-[11px] font-semibold text-slate-400 dark:text-slate-600">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              aria-label="More options"
              aria-expanded={showMenu}
              onClick={() => setShowMenu((v) => !v)}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] transition ${
                showMenu
                  ? "bg-black/8 text-slate-700 dark:bg-white/10 dark:text-slate-200"
                  : "text-slate-400 hover:bg-black/5 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.07] dark:hover:text-slate-300"
              }`}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </button>

            {showMenu ? (
              <div className="absolute right-0 top-10 z-30 w-[192px] overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-1 shadow-[0_16px_40px_rgba(0,0,0,0.12)] dark:border-white/[0.08] dark:bg-[#1a1a1a] dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
                <button
                  type="button"
                  className="flex w-full items-center rounded-[9px] px-3 py-2 text-left text-[12.5px] font-semibold text-slate-800 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                >
                  Save chat
                </button>
                <button
                  type="button"
                  onClick={() => { onClearChat(); setShowMenu(false); }}
                  className="flex w-full items-center rounded-[9px] px-3 py-2 text-left text-[12.5px] font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"
                >
                  Clear messages
                </button>
                <button
                  type="button"
                  onClick={() => { onBack(); setShowMenu(false); }}
                  className="flex w-full items-center rounded-[9px] px-3 py-2 text-left text-[12.5px] font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"
                >
                  {menuBackLabel}
                </button>
              </div>
            ) : null}
          </div>

        </div>
      </header>

      {/* Messages */}
      <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
        <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col xl:max-w-[820px]">

          {messages.length === 0 ? (
            /* Empty state */
            <div className="flex min-h-[calc(100dvh-240px)] flex-col items-start justify-center px-0 py-8">
              <h1 className="text-[28px] font-black tracking-[-0.02em] text-slate-950 dark:text-slate-50 sm:text-[34px]">
                What can I help with?
              </h1>
              <div className="mt-5 flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.slice(0, 4).map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => onSend(sq)}
                    disabled={isSending || usage >= MAX_USAGE}
                    className="rounded-[10px] border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition hover:border-slate-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.09)] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-white/[0.14]"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Message list */
            <div className="space-y-5 pb-3 pt-4">
              {messages.map((message, index) => (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.role === "ai" ? (
                    /* AI message: no bubble, plain text */
                    <div className="group w-full max-w-[100%]">
                      <div>
                        <StudentPdfChatMarkdown
                          streaming={message.streaming}
                          text={message.text}
                        />
                        {message.streaming ? (
                          <span className="ml-1 inline-block h-3.5 w-1 translate-y-0.5 animate-pulse rounded-full bg-slate-400 dark:bg-slate-500" />
                        ) : null}
                      </div>

                      {/* Reaction row */}
                      {!message.streaming && message.text ? (
                        <div className="mt-2.5 flex items-center gap-0.5">
                          <ActionIconButton
                            aria-label={copiedIndex === index ? "Copied" : "Copy"}
                            onClick={() => copyMessage(message.text, index)}
                          >
                            {copiedIndex === index ? (
                              <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                            ) : (
                              <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                            )}
                          </ActionIconButton>
                          <ActionIconButton aria-label="Thumbs up">
                            <ThumbsUp className="h-3.5 w-3.5" strokeWidth={2} />
                          </ActionIconButton>
                          <ActionIconButton aria-label="Thumbs down">
                            <ThumbsDown className="h-3.5 w-3.5" strokeWidth={2} />
                          </ActionIconButton>
                          <ActionIconButton aria-label="Regenerate">
                            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
                          </ActionIconButton>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    /* User message: rounded bubble */
                    <div className="max-w-[78%] rounded-[18px] rounded-br-[5px] bg-white px-4 py-2.5 text-[13.5px] font-medium leading-relaxed text-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.08)] dark:bg-[#1e1e1e] dark:text-slate-200 dark:shadow-[0_2px_10px_rgba(0,0,0,0.3)] sm:max-w-[68%]">
                      {message.text}
                    </div>
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {isSending && !hasStreamingMessage ? (
                <div className="flex justify-start">
                  <div className="flex h-8 items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:0ms] dark:bg-slate-500" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms] dark:bg-slate-500" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms] dark:bg-slate-500" />
                  </div>
                </div>
              ) : null}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      {/* Bottom input bar */}
      <div className="shrink-0 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-2 sm:px-6">
        <div className="mx-auto w-full max-w-[760px] space-y-2 xl:max-w-[820px]">

          {/* Suggestion chips: only when there are messages */}
          {messages.length > 0 ? (
            <div className="-mx-1 overflow-hidden px-1">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {SUGGESTED_QUESTIONS.map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => onSend(sq)}
                    disabled={isSending || usage >= MAX_USAGE}
                    className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-slate-600 shadow-[0_1px_4px_rgba(0,0,0,0.06)] transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400 dark:hover:border-white/[0.14]"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Input card */}
          <div className="overflow-hidden rounded-[20px] border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.07)] transition-shadow focus-within:shadow-[0_6px_28px_rgba(0,0,0,0.11)] dark:border-white/[0.07] dark:bg-[#1a1a1a] dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)]">
            {/* Textarea */}
            <div className="px-4 pt-3.5">
              <textarea
                value={question}
                onChange={(e) => onQuestionChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    onSend();
                  }
                }}
                placeholder="Ask anything"
                rows={1}
                className="max-h-[120px] min-h-[28px] w-full resize-none bg-transparent text-[14px] font-medium leading-relaxed text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-600"
              />
            </div>

            {/* Toolbar row */}
            <div className="flex items-center justify-between px-3 pb-3 pt-2">
              {/* Tool icons */}
              <div className="flex items-center gap-0.5">
                <ToolIconButton aria-label="Attach file">
                  <Paperclip className="h-4 w-4" strokeWidth={1.8} />
                </ToolIconButton>
                <ToolIconButton aria-label="Web search">
                  <Globe className="h-4 w-4" strokeWidth={1.8} />
                </ToolIconButton>
                <ToolIconButton aria-label="Location">
                  <MapPin className="h-4 w-4" strokeWidth={1.8} />
                </ToolIconButton>
                <ToolIconButton aria-label="More tools">
                  <MoreHorizontal className="h-4 w-4" strokeWidth={1.8} />
                </ToolIconButton>
              </div>

              {/* Send / Stop button */}
              <button
                type="button"
                onClick={() => {
                  if (isSending) { onStopStreaming?.(); return; }
                  onSend();
                }}
                disabled={(!question.trim() && !isSending) || usage >= MAX_USAGE}
                className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-slate-950 text-white shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
              >
                {isSending ? (
                  <Square className="h-3 w-3 fill-current" strokeWidth={0} />
                ) : (
                  <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
                )}
              </button>
            </div>
          </div>

          {/* Disclaimer */}
          <p className="hidden text-center text-[10.5px] font-medium leading-none text-slate-400 dark:text-slate-600 min-[380px]:block sm:text-[11px]">
            AI can make mistakes. Please double-check responses.
          </p>
        </div>
      </div>
    </div>
  );
}

/* Small reusable icon button for AI message reactions */
function ActionIconButton({
  children,
  onClick,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  "aria-label": string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
    >
      {children}
    </button>
  );
}

/* Small reusable icon button for the input toolbar */
function ToolIconButton({
  children,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  "aria-label": string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
    >
      {children}
    </button>
  );
}
