"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, MoreHorizontal, Paperclip, Sparkles, Square } from "lucide-react";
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
    <div className="fixed inset-x-0 top-0 z-40 flex h-dvh flex-col overflow-hidden bg-[var(--student-shell)] md:left-[96px] lg:left-[264px]">
      <header className="z-10 flex h-[64px] shrink-0 items-center justify-between gap-2.5 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-3 shadow-[0_4px_14px_rgba(15,23,42,0.04)] sm:px-4 md:h-[76px]">
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] sm:h-9 sm:w-9"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)] sm:h-9 sm:w-9 sm:rounded-[13px]">
            <Sparkles className="h-4 w-4 sm:h-4.5 sm:w-4.5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-[var(--student-text)] sm:text-[14px]">{title}</p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--student-text-muted)]">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label="More chat options"
            aria-expanded={showMenu}
            onClick={() => setShowMenu((current) => !current)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition sm:h-9 sm:w-9 ${
              showMenu
                ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
            }`}
          >
            <MoreHorizontal className="h-4.5 w-4.5" strokeWidth={2} />
          </button>

          {showMenu ? (
            <div className="absolute right-0 top-12 z-30 w-[200px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[0_14px_34px_rgba(15,23,42,0.14)]">
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
              >
                Save chat
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearChat();
                  setShowMenu(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
              >
                Clear messages
              </button>
              <button
                type="button"
                onClick={() => {
                  onBack();
                  setShowMenu(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
              >
                {menuBackLabel}
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <main className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="mx-auto w-full max-w-[960px] space-y-4">
          {messages.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center px-4 py-8 text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                <Sparkles className="h-7 w-7" strokeWidth={2} />
              </div>
              <h1 className="text-[22px] font-bold tracking-tight text-[var(--student-text)]">
                Hi! I&apos;m your PDF assistant
              </h1>
              <p className="mt-3 max-w-[30rem] text-[14px] leading-7 text-[var(--student-text-muted)]">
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
                    <div className="group max-w-[86%]">
                      <div>
                        <StudentPdfChatMarkdown
                          streaming={message.streaming}
                          text={message.text}
                        />
                        {message.streaming ? (
                          <span className="ml-1 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-full bg-[var(--student-accent)]" />
                        ) : null}
                      </div>
                      {!message.streaming && message.text ? (
                        <button
                          type="button"
                          onClick={() => copyMessage(message.text, index)}
                          aria-label={copiedIndex === index ? "Copied" : "Copy AI response"}
                          className="mt-1 inline-flex h-7 w-7 items-center justify-center text-[var(--student-text-muted)] transition hover:text-[var(--student-accent)]"
                        >
                          {copiedIndex === index ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                          ) : (
                            <Copy className="h-3.5 w-3.5" strokeWidth={2.2} />
                          )}
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <div className="max-w-[84%] rounded-[16px] rounded-br-[5px] bg-[var(--student-accent)] px-4 py-3 text-[13px] leading-relaxed text-white">
                      {message.text}
                    </div>
                  )}
                </div>
              ))}
              {isSending && !hasStreamingMessage ? (
                <div className="flex justify-start">
                  <div className="flex min-h-8 items-center gap-1.5 px-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--student-accent)] [animation-delay:0ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--student-accent)] [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--student-accent)] [animation-delay:300ms]" />
                  </div>
                </div>
              ) : null}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>
          
      <div className="shrink-0 border-t border-[var(--student-border)] bg-[var(--student-shell)]/95 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-2 backdrop-blur-xl">
        <div className="mx-auto max-w-[960px] space-y-1.5">
          <div className="-mx-4 overflow-hidden px-4">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {SUGGESTED_QUESTIONS.map((suggestedQuestion) => (
                <button
                  key={suggestedQuestion}
                  type="button"
                  onClick={() => onSend(suggestedQuestion)}
                  disabled={isSending || usage >= MAX_USAGE}
                  className="shrink-0 rounded-full border border-[var(--student-accent-border)] bg-[color-mix(in_srgb,var(--student-accent)_16%,var(--student-surface))] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--student-accent)] shadow-[0_6px_16px_rgba(29,155,240,0.12)] transition hover:bg-[var(--student-accent-soft)] disabled:cursor-not-allowed disabled:opacity-50 md:px-3 md:py-1 md:text-[11px]"
                >
                  {suggestedQuestion}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-2.5 rounded-[28px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.10)] transition-colors focus-within:border-[var(--student-accent-border)]">
            <Paperclip className="mb-2 h-[17px] w-[17px] shrink-0 text-[var(--student-text-muted)]" strokeWidth={2} />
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
              className="max-h-24 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[14px] leading-relaxed text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)] md:min-h-8"
            />
            <button
              type="button"
              onClick={() => {
                if (isSending) {
                  onStopStreaming?.();
                  return;
                }

                onSend();
              }}
              disabled={(!question.trim() && !isSending) || usage >= MAX_USAGE}
              className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white shadow-[0_6px_14px_rgba(29,155,240,0.28)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSending ? (
                <Square className="h-3.5 w-3.5 fill-current" strokeWidth={2.5} />
              ) : (
                <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.5} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
