"use client";

import Link from "next/link";
import {
  ArrowUp,
  Bot,
  Check,
  Clock,
  Copy,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

type SageMessage = {
  id: string;
  role: "user" | "ai";
  text: string;
};

type SageSessionSummary = {
  id: string;
  title: string;
  isGeneral: boolean;
  lastMessage: string | null;
  updatedAt: string;
};

const CANNED_PROMPTS = [
  { label: "Summarize notes", prompt: "Summarize the key concepts and main takeaways from my study material." },
  { label: "Generate practice quiz", prompt: "Create a 5-question multiple choice practice quiz with an answer key at the end." },
  { label: "Create flashcards", prompt: "Generate a list of 8 study flashcards as Q&A pairs for active recall." },
  { label: "Explain a complex concept", prompt: "Explain a complex topic in simple terms with step-by-step examples." },
];

export function SageClient({
  initialSessionId,
  initialResourceId,
}: {
  initialSessionId?: string;
  initialResourceId?: string;
}) {
  const [sessions, setSessions] = useState<SageSessionSummary[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(initialSessionId ?? null);
  const [messages, setMessages] = useState<SageMessage[]>([]);
  const [sessionTitle, setSessionTitle] = useState("Sage AI Assistant");
  const [isGeneral, setIsGeneral] = useState(true);

  const [inputMessage, setInputMessage] = useState("");
  const [loadingSession, setLoadingSession] = useState(false);
  const [sending, setSending] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [sharedMessageId, setSharedMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load history list
  useEffect(() => {
    fetchSessions();
  }, []);

  // Initialize or load current session
  useEffect(() => {
    if (initialSessionId) {
      loadSession(initialSessionId);
    } else if (initialResourceId) {
      startSession({ resourceId: initialResourceId });
    } else {
      startSession({});
    }
  }, [initialSessionId, initialResourceId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function fetchSessions() {
    try {
      const res = await fetch("/api/sage/sessions?limit=20");
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions ?? []);
      }
    } catch {
      // Ignore network errors
    }
  }

  async function startSession(params: { sessionId?: string; resourceId?: string }) {
    setLoadingSession(true);
    try {
      const res = await fetch("/api/sage/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      if (res.ok) {
        const data = await res.json();
        setCurrentSessionId(data.session.id);
        setSessionTitle(data.session.title ?? "Sage AI Assistant");
        setIsGeneral(data.session.isGeneral);
        setMessages(data.messages ?? []);
      }
    } catch {
      // Handled gracefully
    } finally {
      setLoadingSession(false);
    }
  }

  async function loadSession(sessionId: string) {
    await startSession({ sessionId });
  }

  function handleNewChat() {
    setCurrentSessionId(null);
    setMessages([]);
    setSessionTitle("New Chat");
    setIsGeneral(true);
    startSession({});
  }

  async function handleSend(textToSend?: string) {
    const text = (textToSend ?? inputMessage).trim();
    if (!text || sending) return;

    let activeSessionId = currentSessionId;

    if (!activeSessionId) {
      setLoadingSession(true);
      try {
        const res = await fetch("/api/sage/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const data = await res.json();
          activeSessionId = data.session.id;
          setCurrentSessionId(activeSessionId);
          setIsGeneral(true);
        }
      } catch {
        setLoadingSession(false);
        return;
      }
      setLoadingSession(false);
    }

    if (!activeSessionId) return;

    const userMsgId = `temp-user-${Date.now()}`;
    const userMsg: SageMessage = { id: userMsgId, role: "user", text };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setSending(true);

    const aiMsgId = `temp-ai-${Date.now()}`;
    setMessages((prev) => [...prev, { id: aiMsgId, role: "ai", text: "" }]);

    try {
      const res = await fetch(`/api/sage/sessions/${activeSessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId ? { ...m, text: errData?.error ?? "Sage encountered an issue. Please try again." } : m,
          ),
        );
        return;
      }

      if (res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let fullText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n").filter(Boolean);

          for (const line of lines) {
            try {
              const parsed = JSON.parse(line);
              if (parsed.type === "delta" && typeof parsed.text === "string") {
                fullText += parsed.text;
                setMessages((prev) =>
                  prev.map((m) => (m.id === aiMsgId ? { ...m, text: fullText } : m)),
                );
              } else if (parsed.type === "done" && typeof parsed.text === "string") {
                fullText = parsed.text;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === aiMsgId
                      ? {
                          ...m,
                          id: parsed.assistantMessageId || m.id,
                          text: fullText,
                        }
                      : m.id === userMsgId
                        ? { ...m, id: parsed.userMessageId || m.id }
                        : m,
                  ),
                );
              }
            } catch {
              // Ignore partial stream line chunks
            }
          }
        }
      }
      fetchSessions();
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId ? { ...m, text: "Sorry, network connection failed. Try again." } : m,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  }

  function shareText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setSharedMessageId(id);
    setTimeout(() => setSharedMessageId(null), 2000);
  }

  return (
    <div className="flex h-[calc(100vh-80px)] w-full overflow-hidden rounded-[24px] border border-[var(--student-border)] dark:border-[var(--student-border-strong)] bg-[var(--student-surface)] shadow-md">
      {/* Sidebar - Sessions History */}
      <aside className="hidden w-72 flex-col border-r border-[var(--student-border)] bg-[var(--student-surface-alt)] p-4 md:flex">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-[var(--student-accent)] text-[14px] font-bold text-white shadow-sm transition hover:bg-[var(--student-accent-strong)]"
        >
          <Plus className="h-4 w-4" />
          New Sage Chat
        </button>

        <div className="mt-5 flex-1 overflow-y-auto space-y-1">
          <p className="px-2 text-[11px] font-black uppercase tracking-wider text-[var(--student-text-muted)]">
            Recent Conversations
          </p>

          {sessions.length === 0 ? (
            <p className="px-2 py-4 text-[13px] text-[var(--student-text-muted)] italic">
              No recent chats yet.
            </p>
          ) : (
            sessions.map((s) => {
              const active = s.id === currentSessionId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => loadSession(s.id)}
                  className={`flex w-full items-start gap-3 rounded-[14px] px-3 py-2.5 text-left text-[13.5px] transition ${
                    active
                      ? "bg-[var(--student-surface)] font-semibold text-[var(--student-text)] shadow-sm ring-1 ring-[var(--student-border)]"
                      : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface)] hover:text-[var(--student-text)]"
                  }`}
                >
                  <MessageSquare className={`mt-0.5 h-4 w-4 shrink-0 ${active ? "text-[var(--student-accent)]" : "text-slate-400"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{s.title || "Study Session"}</p>
                    {s.lastMessage ? (
                      <p className="truncate text-[11.5px] text-[var(--student-text-muted)] opacity-80">{s.lastMessage}</p>
                    ) : null}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Brand Info */}
        <div className="border-t border-[var(--student-border)] pt-3 text-center text-[12px] text-[var(--student-text-muted)]">
          <span className="font-semibold text-[var(--student-text)]">Sage AI Assistant</span> · Studora
        </div>
      </aside>

      {/* Main Chat Container */}
      <main className="flex flex-1 flex-col bg-[var(--student-surface)]">
        {/* Top Header */}
        <header className="flex h-14 items-center justify-between border-b border-[var(--student-border)] px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[var(--student-text)]">{sessionTitle}</h2>
              <p className="text-[11.5px] font-medium text-[var(--student-text-muted)]">
                {isGeneral ? "General AI Study Assistant" : "Document Connected"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-1.5 text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface)] md:hidden"
            >
              <Plus className="h-3.5 w-3.5" /> New Chat
            </button>
          </div>
        </header>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {loadingSession ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--student-accent)]" />
            </div>
          ) : messages.length === 0 ? (
            /* Empty State / Canned Prompts */
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--student-accent-soft)] text-[var(--student-accent)] shadow-sm">
                <Sparkles className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-[20px] font-bold text-[var(--student-text)]">
                Meet Sage, your AI Study Assistant
              </h3>
              <p className="mt-2 text-[14px] text-[var(--student-text-muted)]">
                Ask anything about your courses, summarize notes, generate practice quizzes, or break down complex concepts.
              </p>

              <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                {CANNED_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleSend(item.prompt)}
                    className="flex flex-col items-start rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-4 text-left shadow-sm transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-surface)]"
                  >
                    <span className="text-[13px] font-bold text-[var(--student-text)]">{item.label}</span>
                    <span className="mt-1 text-[12px] text-[var(--student-text-muted)] line-clamp-2">{item.prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Message Feed */
            messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={m.id}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser ? (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  ) : null}

                  <div className={`group relative max-w-[85%] rounded-[20px] px-4 py-3 text-[14.5px] leading-6 sm:max-w-[75%] ${
                    isUser
                      ? "bg-[var(--student-accent)] text-white shadow-sm"
                      : "border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text)]"
                  }`}>
                    {/* Rendered text content */}
                    <div className="whitespace-pre-wrap break-words font-sans">
                      {m.text || (sending && m.role === "ai" ? "Thinking…" : "")}
                    </div>

                    {/* Actions for AI responses */}
                    {!isUser && m.text ? (
                      <div className="mt-2.5 flex items-center gap-3 border-t border-slate-200/50 pt-2 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => copyText(m.id, m.text)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--student-text-muted)] hover:text-[var(--student-text)] transition"
                        >
                          {copiedMessageId === m.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => shareText(m.id, m.text)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--student-text-muted)] hover:text-[var(--student-text)] transition"
                        >
                          {sharedMessageId === m.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied link
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3.5 w-3.5" /> Share
                            </>
                          )}
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {isUser ? (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <User className="h-4 w-4" />
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Composer */}
        <footer className="border-t border-[var(--student-border)] p-4 bg-[var(--student-surface)]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-end gap-2 rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-2 focus-within:border-[var(--student-accent-border)] focus-within:ring-2 focus-within:ring-[var(--student-accent-soft)]"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask Sage anything, generate a quiz, summarize notes…"
              className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[14.5px] font-medium text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)]"
            />

            <button
              type="submit"
              disabled={!inputMessage.trim() || sending}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--student-accent)] text-white transition hover:bg-[var(--student-accent-strong)] disabled:opacity-40 disabled:hover:bg-[var(--student-accent)]"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" strokeWidth={2.6} />}
            </button>
          </form>
        </footer>
      </main>
    </div>
  );
}
