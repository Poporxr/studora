"use client";

import Link from "next/link";
import {
  ArrowUp,
  Bot,
  Check,
  Clock,
  Copy,
  FileText,
  History,
  Loader2,
  MessageSquare,
  Plus,
  Share2,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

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

function formatTimeAgo(isoString: string) {
  try {
    const date = new Date(isoString);
    const diffMs = Date.now() - date.getTime();
    const minutes = Math.max(1, Math.floor(diffMs / 60_000));
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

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
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Fetch session history
  useEffect(() => {
    fetchSessions();
  }, [currentSessionId]);

  // Load active session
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
      const res = await fetch("/api/sage/sessions?limit=25");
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
      // Ignore error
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
    setMobileDrawerOpen(false);
    startSession({});
  }

  function selectSessionFromHistory(sessionId: string) {
    setMobileDrawerOpen(false);
    loadSession(sessionId);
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
          setCurrentSessionId(data.session.id);
        }
      } catch {
        setLoadingSession(false);
        return;
      }
      setLoadingSession(false);
    }

    if (!activeSessionId) return;

    const userMsg: SageMessage = { id: `user-${Date.now()}`, role: "user", text };
    const tempAiId = `ai-${Date.now()}`;
    const aiPlaceholder: SageMessage = { id: tempAiId, role: "ai", text: "" };

    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    setInputMessage("");
    setSending(true);

    try {
      const res = await fetch(`/api/sage/sessions/${activeSessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Stream error" }));
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAiId
              ? { ...m, text: `⚠️ Error: ${err.error || "Could not generate response."}` }
              : m,
          ),
        );
        setSending(false);
        return;
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });

          setMessages((prev) =>
            prev.map((m) => (m.id === tempAiId ? { ...m, text: accumulated } : m)),
          );
        }
      }

      fetchSessions();
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempAiId
            ? { ...m, text: "⚠️ Network connection error. Please try again." }
            : m,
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
    if (navigator.share) {
      navigator.share({ title: "Sage AI Response", text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      setSharedMessageId(id);
      setTimeout(() => setSharedMessageId(null), 2000);
    }
  }

  return (
    <div className="flex h-full min-h-[calc(100vh-64px)] w-full flex-col bg-[#f5f5f5] dark:bg-[#0d0d0d] md:flex-row md:overflow-hidden">
      {/* ── Center Main Column (Chat Window & Composer) ── */}
      <main className="flex min-w-0 flex-1 flex-col h-full bg-[#f5f5f5] dark:bg-[#0d0d0d] md:border-r md:border-slate-200/80 dark:md:border-white/[0.06]">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#111]/90">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
              <Bot className="h-4.5 w-4.5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[14px] font-black text-slate-900 dark:text-white">
                {sessionTitle}
              </h1>
              {!isGeneral ? (
                <p className="truncate text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  Resource Linked Chat
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-[12px] font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.1]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span className="hidden sm:inline">New Chat</span>
            </button>

            {/* Mobile Drawer Trigger (Right Sidebar Trigger on Mobile) */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="View recent chats"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06] lg:hidden"
            >
              <History className="h-4.5 w-4.5" strokeWidth={2.2} />
            </button>
          </div>
        </header>

        {/* Message Feed Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loadingSession ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : messages.length === 0 ? (
            /* Empty State (Matching Mobile Screen UI) */
            <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/10 text-violet-500">
                <Bot className="h-8 w-8" strokeWidth={2} />
              </div>
              <h2 className="mt-4 text-[22px] font-extrabold text-slate-900 dark:text-white">
                What can I help with?
              </h2>
              <p className="mt-2 text-[14px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                Ask Sage anything about your courses, generate revision quizzes, summarize notes, or break down assignment questions.
              </p>

              <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                {CANNED_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleSend(item.prompt)}
                    className="flex flex-col items-start rounded-[16px] border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:border-violet-500/40 hover:bg-slate-50 dark:border-white/[0.06] dark:bg-[#141416] dark:hover:border-violet-500/40 dark:hover:bg-[#1a1a1e]"
                  >
                    <span className="text-[13px] font-bold text-slate-900 dark:text-white">
                      {item.label}
                    </span>
                    <span className="mt-1 text-[11.5px] font-medium leading-normal text-slate-400 dark:text-slate-500 line-clamp-2">
                      {item.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Messages Feed */
            messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={m.id}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser ? (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  ) : null}

                  <div
                    className={`group relative max-w-[85%] rounded-[20px] px-4 py-3 text-[14px] leading-6 sm:max-w-[75%] ${
                      isUser
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm"
                        : "border border-slate-200/80 bg-white text-slate-900 dark:border-white/[0.06] dark:bg-[#141416] dark:text-white"
                    }`}
                  >
                    <div className="whitespace-pre-wrap break-words font-sans">
                      {m.text || (sending && m.role === "ai" ? "Thinking…" : "")}
                    </div>

                    {!isUser && m.text ? (
                      <div className="mt-2.5 flex items-center gap-3 border-t border-slate-100 pt-2 dark:border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() => copyText(m.id, m.text)}
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-400 transition hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300"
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
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-400 transition hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300"
                        >
                          {sharedMessageId === m.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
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
        <footer className="border-t border-slate-200/80 bg-white p-3 dark:border-white/[0.06] dark:bg-[#111]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-end gap-2 rounded-[20px] border border-slate-200 bg-slate-50 p-2 transition focus-within:border-slate-400 focus-within:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:focus-within:border-white/20 dark:focus-within:bg-black"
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
              className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-3 py-2 text-[14px] font-medium text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
            />

            <button
              type="submit"
              disabled={!inputMessage.trim() || sending}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-slate-800 disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" strokeWidth={2.6} />
              )}
            </button>
          </form>
        </footer>
      </main>

      {/* ── Desktop Right Rail Column (Recents History) ── */}
      <aside className="hidden h-full w-[300px] shrink-0 overflow-y-auto border-l border-slate-200/80 px-4 py-4 dark:border-white/[0.06] lg:block xl:w-[336px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="space-y-3">
          <section className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111] dark:shadow-none">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Clock className="h-[14px] w-[14px] text-slate-400 dark:text-slate-500" strokeWidth={2.2} />
                <h2 className="text-[12px] font-black uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                  Recent Conversations
                </h2>
              </div>
              <button
                type="button"
                onClick={handleNewChat}
                className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
                title="New Chat"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
              </button>
            </div>

            <div className="p-2 space-y-1">
              {sessions.length === 0 ? (
                <div className="px-3 py-6 text-center text-[12px] text-slate-400 dark:text-slate-500">
                  No conversation history yet.
                </div>
              ) : (
                sessions.map((s) => {
                  const active = currentSessionId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSessionFromHistory(s.id)}
                      className={`flex w-full flex-col items-start rounded-[12px] px-3 py-2.5 text-left transition ${
                        active
                          ? "bg-slate-100 font-bold text-slate-900 dark:bg-white/[0.08] dark:text-white"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-semibold">
                          {s.title}
                        </span>
                        <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
                          {formatTimeAgo(s.updatedAt)}
                        </span>
                      </div>
                      {s.lastMessage ? (
                        <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-400 dark:text-slate-500">
                          {s.lastMessage}
                        </span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </aside>

      {/* ── Mobile Right Sidebar Drawer ── */}
      {mobileDrawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Drawer Container */}
          <div className="fixed inset-y-0 right-0 z-50 flex w-[300px] max-w-[85vw] flex-col border-l border-slate-200/80 bg-white p-4 shadow-2xl dark:border-white/[0.06] dark:bg-[#141416]">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" strokeWidth={2.2} />
                <h3 className="text-[13px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Recent Chats
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex-1 overflow-y-auto space-y-1">
              <button
                type="button"
                onClick={handleNewChat}
                className="flex w-full items-center gap-2 rounded-[12px] border border-dashed border-slate-300 p-2.5 text-[12.5px] font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.04]"
              >
                <Plus className="h-4 w-4" /> New Chat
              </button>

              {sessions.map((s) => {
                const active = currentSessionId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectSessionFromHistory(s.id)}
                    className={`flex w-full flex-col items-start rounded-[12px] px-3 py-2.5 text-left transition ${
                      active
                        ? "bg-slate-100 font-bold text-slate-900 dark:bg-white/[0.08] dark:text-white"
                        : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] font-semibold">
                        {s.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
                        {formatTimeAgo(s.updatedAt)}
                      </span>
                    </div>
                    {s.lastMessage ? (
                      <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-400 dark:text-slate-500">
                        {s.lastMessage}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
