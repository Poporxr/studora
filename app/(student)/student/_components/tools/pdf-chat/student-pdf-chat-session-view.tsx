"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, MoreHorizontal, Paperclip, Sparkles } from "lucide-react";
import { MAX_USAGE, SUGGESTED_QUESTIONS } from "./student-pdf-chat-constants";
import type { ChatMessage } from "./student-pdf-chat-types";

export function ChatSessionView({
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
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[13px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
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
                ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                : "border-[#e2e8f0] bg-white text-slate-500 hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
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
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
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
                    <div className="mr-2 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
                      <Sparkles className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                    </div>
                  ) : null}
                  <div
                    className={`max-w-[84%] rounded-[16px] px-4 py-3 text-[13px] leading-relaxed ${
                      message.role === "user"
                        ? "rounded-br-[5px] bg-[var(--student-accent)] text-white"
                        : "rounded-bl-[5px] border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_4px_14px_rgba(15,23,42,0.04)]"
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}
              {isSending ? (
                <div className="flex justify-start">
                  <div className="mr-2 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
                    <Sparkles className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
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
            <p className="mb-2 text-[12px] font-bold text-[var(--student-accent)]">Try asking</p>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {SUGGESTED_QUESTIONS.map((suggestedQuestion) => (
                <button
                  key={suggestedQuestion}
                  type="button"
                  onClick={() => onSend(suggestedQuestion)}
                  disabled={isSending || usage >= MAX_USAGE}
                  className="shrink-0 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)] disabled:cursor-not-allowed disabled:opacity-50 md:px-3 md:py-1.5"
                >
                  {suggestedQuestion}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-2.5 rounded-[28px] border border-[#e2e8f0] bg-white px-3.5 py-2 shadow-[0_10px_28px_rgba(15,23,42,0.10)] transition-colors focus-within:border-[var(--student-accent-border)] md:py-1.5">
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
              className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white shadow-[0_6px_14px_rgba(29,155,240,0.28)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
