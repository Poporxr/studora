"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, MoreHorizontal, Paperclip, Sparkles, Square } from "lucide-react";
import { MAX_USAGE, SUGGESTED_QUESTIONS } from "./student-pdf-chat-constants";
import type { ChatMessage } from "./student-pdf-chat-types";

function isMarkdownTable(lines: string[], startIndex: number) {
  const header = lines[startIndex];
  const divider = lines[startIndex + 1];

  return (
    Boolean(header?.includes("|")) &&
    Boolean(divider?.includes("|")) &&
    /^(\s*\|?\s*:?-{3,}:?\s*)+\|?\s*$/.test(divider)
  );
}

function splitTableRow(row: string) {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function normalizeMessageText(text: string) {
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<p>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .trim();
}

function InlineText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\\\([^)]+\\\)|\b[A-Za-z][A-Za-z0-9]*_\{[^}]+\}|\b[A-Za-z][A-Za-z0-9]*\^\{[^}]+\}|\b[A-Za-z][A-Za-z0-9]*\^[0-9]+|[A-Z]\s*\/\s*[A-Za-z0-9]+)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong
              key={`${part}-${index}`}
              className="font-black text-[var(--student-text)]"
            >
              {part.slice(2, -2)}
            </strong>
          );
        }

        if (part.startsWith("\\(") && part.endsWith("\\)")) {
          return <FormulaText key={`${part}-${index}`} value={part.slice(2, -2)} />;
        }

        if (/^[A-Za-z][A-Za-z0-9]*_\{[^}]+\}$/.test(part)) {
          const [base, subscript] = part.split("_{");

          return (
            <span key={`${part}-${index}`} className="font-semibold">
              {base}
              <sub className="text-[0.72em]">{subscript?.replace("}", "")}</sub>
            </span>
          );
        }

        if (/^[A-Za-z][A-Za-z0-9]*\^\{[^}]+\}$/.test(part)) {
          const [base, exponent] = part.split("^{");

          return (
            <span key={`${part}-${index}`} className="font-semibold">
              {base}
              <sup className="text-[0.72em]">{exponent?.replace("}", "")}</sup>
            </span>
          );
        }

        if (/^[A-Za-z][A-Za-z0-9]*\^[0-9]+$/.test(part)) {
          const [base, exponent] = part.split("^");

          return (
            <span key={`${part}-${index}`} className="font-semibold">
              {base}
              <sup className="text-[0.72em]">{exponent}</sup>
            </span>
          );
        }

        if (/^[A-Z]\s*\/\s*[A-Za-z0-9]+$/.test(part)) {
          const [top, bottom] = part.split("/");

          return (
            <span
              key={`${part}-${index}`}
              className="mx-0.5 inline-flex translate-y-1 flex-col items-center align-middle text-[0.86em] font-semibold leading-none"
            >
              <span>{top?.trim()}</span>
              <span className="my-0.5 h-px w-full min-w-4 bg-current" />
              <span>{bottom?.trim()}</span>
            </span>
          );
        }

        return <span key={`${part}-${index}`}>{part}</span>;
      })}
    </>
  );
}

function FormulaText({ value }: { value: string }) {
  const normalized = value
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1/$2")
    .replace(/\\cdot/g, "·")
    .replace(/\\times/g, "×")
    .replace(/\\min/g, "min")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .trim();
  const tokens = normalized.split(/(\s*=\s*|\s*\+\s*|\s*-\s*|\s*·\s*|\s*×\s*|\s*\/\s*|[A-Za-z][A-Za-z0-9]*_\{[^}]+\}|[A-Za-z][A-Za-z0-9]*\^\{[^}]+\}|[A-Za-z][A-Za-z0-9]*\^[0-9]+)/g);

  return (
    <span className="mx-1 inline-flex max-w-full flex-wrap items-center gap-1 rounded-md border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-1.5 py-0.5 font-mono text-[0.92em] text-[var(--student-text)]">
      {tokens.filter(Boolean).map((token, index) => {
        const compact = token.trim();

        if (!compact) return null;

        if (compact === "/") {
          return <span key={`${token}-${index}`}>/</span>;
        }

        if (/^[A-Za-z][A-Za-z0-9]*_\{[^}]+\}$/.test(compact)) {
          const [base, subscript] = compact.split("_{");

          return (
            <span key={`${token}-${index}`}>
              {base}
              <sub>{subscript?.replace("}", "")}</sub>
            </span>
          );
        }

        if (/^[A-Za-z][A-Za-z0-9]*\^\{[^}]+\}$/.test(compact)) {
          const [base, exponent] = compact.split("^{");

          return (
            <span key={`${token}-${index}`}>
              {base}
              <sup>{exponent?.replace("}", "")}</sup>
            </span>
          );
        }

        if (/^[A-Za-z][A-Za-z0-9]*\^[0-9]+$/.test(compact)) {
          const [base, exponent] = compact.split("^");

          return (
            <span key={`${token}-${index}`}>
              {base}
              <sup>{exponent}</sup>
            </span>
          );
        }

        return <span key={`${token}-${index}`}>{compact}</span>;
      })}
    </span>
  );
}

function MessageContent({ streaming, text }: { streaming?: boolean; text: string }) {
  if (streaming) {
    return (
      <div className="whitespace-pre-wrap text-[13.5px] leading-7 text-[var(--student-text)]">
        <InlineText text={normalizeMessageText(text)} />
      </div>
    );
  }

  const lines = normalizeMessageText(text).split("\n");
  const elements: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    if (isMarkdownTable(lines, index)) {
      const header = splitTableRow(lines[index] ?? "");
      const rows: string[][] = [];
      index += 2;

      while (index < lines.length && lines[index]?.includes("|")) {
        rows.push(splitTableRow(lines[index] ?? ""));
        index += 1;
      }

      elements.push(
        <div
          key={`table-${index}`}
          className="-mx-1 my-3 overflow-x-auto rounded-[14px] border border-[var(--student-border)] [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 [&::-webkit-scrollbar]:hidden"
        >
          <table className="min-w-[620px] border-collapse text-left text-[12px] sm:min-w-full sm:text-[12.5px]">
            <thead className="bg-[var(--student-surface-alt)] text-[var(--student-text)]">
              <tr>
                {header.map((cell) => (
                  <th
                    key={cell}
                    className="border-b border-r border-[var(--student-border)] px-3 py-2 font-black last:border-r-0"
                  >
                    <InlineText text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`${row.join("-")}-${rowIndex}`}>
                  {header.map((_, cellIndex) => (
                    <td
                      key={`${rowIndex}-${cellIndex}`}
                      className="border-b border-r border-[var(--student-border)] px-3 py-2 align-top text-[var(--student-text-muted)] last:border-r-0"
                    >
                      <InlineText text={row[cellIndex] ?? ""} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    const line = lines[index]?.trim() ?? "";

    if (!line) {
      index += 1;
      continue;
    }

    if (/^#{1,3}\s+/.test(line)) {
      elements.push(
        <p key={`heading-${index}`} className="mt-3 text-[14px] font-black text-[var(--student-text)]">
          <InlineText text={line.replace(/^#{1,3}\s+/, "")} />
        </p>,
      );
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const items: string[] = [];

      while (
        index < lines.length &&
        (/^[-*]\s+/.test(lines[index]?.trim() ?? "") ||
          /^\d+\.\s+/.test(lines[index]?.trim() ?? ""))
      ) {
        items.push((lines[index] ?? "").trim().replace(/^[-*]\s+/, "").replace(/^\d+\.\s+/, ""));
        index += 1;
      }

      elements.push(
        <ul key={`list-${index}`} className="my-2 space-y-1.5 pl-4">
          {items.map((item) => (
            <li key={item} className="list-disc text-[13.5px] leading-6 text-[var(--student-text)]">
              <InlineText text={item} />
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    elements.push(
      <p key={`paragraph-${index}`} className="my-1.5 text-[13.5px] leading-7 text-[var(--student-text)]">
        <InlineText text={line} />
      </p>,
    );
    index += 1;
  }

  return <>{elements}</>;
}

export function ChatSessionView({
  question,
  messages,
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
  question: string;
  messages: ChatMessage[];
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
          aria-label="Back to PDF chat setup"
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
                Change PDF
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
                        <MessageContent streaming={message.streaming} text={message.text} />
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
