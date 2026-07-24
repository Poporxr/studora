"use client";

import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import {
  ArrowLeft,
  ArrowUp,
  Bot,
  Check,
  Clock,
  Copy,
  Ellipsis,
  FileText,
  Globe,
  Lightbulb,
  Loader2,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  TextAlignEnd,
  ThumbsDown,
  ThumbsUp,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

type SageAttachment = {
  id: string;
  title: string;
  category?: string;
  pages?: string;
  fileSize?: string;
  thumbnailUrl?: string | null;
};

type SageMessage = {
  id: string;
  role: "user" | "ai";
  text: string;
  attachment?: SageAttachment | null;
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

// ── Right Rail Section Container (Home & Profile Page Styling) ────────────────
function RailSection({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111] dark:shadow-none">
      <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Icon className="h-[14px] w-[14px] text-slate-400 dark:text-slate-500" strokeWidth={2.2} />
          <h2 className="text-[12px] font-black uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
            {title}
          </h2>
        </div>
        {action}
      </div>
      <div className="p-3">{children}</div>
    </section>
  );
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
  const [sessionTitle, setSessionTitle] = useState("Sage");
  const [documentSubTitle, setDocumentSubTitle] = useState<string | null>(null);
  const [isGeneral, setIsGeneral] = useState(true);

  const [inputMessage, setInputMessage] = useState("");
  const [stagedAttachment, setStagedAttachment] = useState<SageAttachment | null>(null);
  const [webSearchOn, setWebSearchOn] = useState(false);
  const [thinkOn, setThinkOn] = useState(false);

  const [loadingSession, setLoadingSession] = useState(false);
  const [sending, setSending] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [sharedMessageId, setSharedMessageId] = useState<string | null>(null);
  const [reactions, setReactions] = useState<Record<string, "up" | "down" | null>>({});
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
      // Ignore error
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
        setSessionTitle("Sage");
        setDocumentSubTitle(data.session.isGeneral ? null : (data.session.title || "Resource session"));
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
    setSessionTitle("Sage");
    setDocumentSubTitle(null);
    setIsGeneral(true);
    setStagedAttachment(null);
    setMobileDrawerOpen(false);
    startSession({});
  }

  function selectSessionFromHistory(sessionId: string) {
    setMobileDrawerOpen(false);
    loadSession(sessionId);
  }

  async function handleSend(textToSend?: string) {
    const text = (textToSend ?? inputMessage).trim();
    if ((!text && !stagedAttachment) || sending) return;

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

    const userMsgText = text || (stagedAttachment ? `Tell me about ${stagedAttachment.title}` : "");
    const userMsg: SageMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: userMsgText,
      attachment: stagedAttachment,
    };
    const tempAiId = `ai-${Date.now()}`;
    const aiPlaceholder: SageMessage = { id: tempAiId, role: "ai", text: "" };

    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    setInputMessage("");
    setStagedAttachment(null);
    setSending(true);

    try {
      const res = await fetch(`/api/sage/sessions/${activeSessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsgText }),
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

  function handleRegenerate(messageId: string) {
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;
    const priorUserMsg = [...messages.slice(0, idx)].reverse().find((m) => m.role === "user");
    if (!priorUserMsg) return;

    handleSend(priorUserMsg.text);
  }

  function toggleReaction(id: string, type: "up" | "down") {
    setReactions((prev) => ({
      ...prev,
      [id]: prev[id] === type ? null : type,
    }));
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
      {/* ── CENTER MAIN CHAT COLUMN ── */}
      <main className="flex min-w-0 flex-1 flex-col h-full bg-[#f5f5f5] dark:bg-[#0d0d0d] md:border-r md:border-slate-200/80 dark:md:border-white/[0.06]">
        {/* PDF Chat Header in Session Style */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/90 px-3 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#111]/90">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/student/home"
              aria-label="Back to home"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"
            >
              <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2.2} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-extrabold text-slate-900 dark:text-white">
                {sessionTitle}
              </h1>
              {documentSubTitle ? (
                <p className="truncate text-[11.5px] font-semibold text-slate-400 dark:text-slate-500">
                  {documentSubTitle}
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

            {/* Mobile Right Sidebar Trigger Icon */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open recent chats sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06] lg:hidden"
            >
              <TextAlignEnd className="h-5 w-5" strokeWidth={2.2} />
            </button>
          </div>
        </header>

        {/* Message Feed Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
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
              <h2 className="mt-4 text-[24px] font-extrabold text-slate-900 dark:text-white">
                What can I help with?
              </h2>
              <p className="mt-2 max-w-[300px] text-[14.5px] font-medium leading-[21px] text-slate-500 dark:text-slate-400">
                Ask me anything about your course materials, practice quizzes, or revision notes.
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
            /* PDF Chat Session Messages Feed */
            messages.map((m) => {
              const isUser = m.role === "user";
              const react = reactions[m.id];
              return (
                <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                  {/* Staged Document Attachment Card */}
                  {m.attachment ? (
                    <div className="mb-2 max-w-[280px] overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-3 shadow-sm dark:border-white/[0.06] dark:bg-[#141416]">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-red-500">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-bold text-slate-900 dark:text-white">
                            {m.attachment.title}
                          </p>
                          <p className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
                            {m.attachment.category || "Document"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* Message Content */}
                  {isUser ? (
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-3xl rounded-br-md px-4 py-2.5 bg-slate-200/80 dark:bg-white/[0.08] text-slate-900 dark:text-white font-medium text-[15px] leading-relaxed">
                      {m.text}
                    </div>
                  ) : (
                    /* AI Assistant Response with Proper Markdown Parsing */
                    <div className="w-full max-w-full">
                      <div className="prose dark:prose-invert max-w-none text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 prose-headings:font-bold prose-headings:text-slate-900 dark:prose-headings:text-white prose-p:my-2 prose-pre:my-3 prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:rounded-xl prose-code:rounded prose-code:bg-slate-200/60 dark:prose-code:bg-white/[0.1] prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[13px] prose-code:font-mono">
                        {m.text ? (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                          >
                            {m.text}
                          </ReactMarkdown>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-400 animate-pulse">
                            <Sparkles className="h-4 w-4" /> Thinking…
                          </span>
                        )}
                      </div>

                      {/* In-Session Action Bar (Copy, ThumbsUp, ThumbsDown, Regenerate, Share) */}
                      {m.text ? (
                        <div className="mt-2 flex items-center gap-1 text-slate-400 dark:text-slate-500">
                          <button
                            type="button"
                            onClick={() => copyText(m.id, m.text)}
                            className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-200/60 dark:hover:bg-white/[0.06] hover:text-slate-700 dark:hover:text-slate-300"
                            title="Copy text"
                          >
                            {copiedMessageId === m.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" strokeWidth={2.2} />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleReaction(m.id, "up")}
                            className={`flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-200/60 dark:hover:bg-white/[0.06] ${
                              react === "up" ? "text-violet-500" : "hover:text-slate-700 dark:hover:text-slate-300"
                            }`}
                            title="Helpful response"
                          >
                            <ThumbsUp className="h-3.5 w-3.5" strokeWidth={2.2} />
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleReaction(m.id, "down")}
                            className={`flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-200/60 dark:hover:bg-white/[0.06] ${
                              react === "down" ? "text-red-500" : "hover:text-slate-700 dark:hover:text-slate-300"
                            }`}
                            title="Unhelpful response"
                          >
                            <ThumbsDown className="h-3.5 w-3.5" strokeWidth={2.2} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRegenerate(m.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-200/60 dark:hover:bg-white/[0.06] hover:text-slate-700 dark:hover:text-slate-300"
                            title="Regenerate"
                          >
                            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.2} />
                          </button>

                          <button
                            type="button"
                            onClick={() => shareText(m.id, m.text)}
                            className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-200/60 dark:hover:bg-white/[0.06] hover:text-slate-700 dark:hover:text-slate-300"
                            title="Share message"
                          >
                            {sharedMessageId === m.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Share2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                            )}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Composer (Exact UI from Mobile AiComposer) */}
        <footer className="p-3 bg-[#f5f5f5] dark:bg-[#0d0d0d]">
          <div className="rounded-[26px] border border-slate-200/80 bg-white px-4 pb-2.5 pt-3 shadow-sm dark:border-white/[0.08] dark:bg-[#141416] focus-within:border-slate-400 dark:focus-within:border-white/20">
            {/* Staged Attachment inside Composer */}
            {stagedAttachment ? (
              <div className="relative mb-2.5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-bold text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-white">
                <FileText className="h-3.5 w-3.5 text-red-500" />
                <span className="max-w-[200px] truncate">{stagedAttachment.title}</span>
                <button
                  type="button"
                  onClick={() => setStagedAttachment(null)}
                  className="ml-1 flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : null}

            {/* Input Textarea */}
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
              placeholder={stagedAttachment ? "Add a question, or send as-is" : "Ask anything"}
              className="max-h-32 min-h-[32px] w-full resize-none bg-transparent text-[15px] font-medium text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
            />

            {/* Bottom Toolbar Row inside Composer */}
            <div className="mt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const sampleDocName = prompt("Attach document or paste resource title:");
                    if (sampleDocName) {
                      setStagedAttachment({
                        id: `doc-${Date.now()}`,
                        title: sampleDocName,
                        category: "PDF",
                      });
                    }
                  }}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                    stagedAttachment
                      ? "bg-violet-500/10 text-violet-500"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/[0.05] dark:text-slate-400 dark:hover:bg-white/[0.1]"
                  }`}
                  title="Attach document"
                >
                  <Paperclip className="h-4 w-4" strokeWidth={2.2} />
                </button>

                <button
                  type="button"
                  onClick={() => setWebSearchOn((v) => !v)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                    webSearchOn
                      ? "bg-violet-500/10 text-violet-500"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/[0.05] dark:text-slate-400 dark:hover:bg-white/[0.1]"
                  }`}
                  title="Search Web"
                >
                  <Globe className="h-4 w-4" strokeWidth={2.2} />
                </button>

                <button
                  type="button"
                  onClick={() => setThinkOn((v) => !v)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                    thinkOn
                      ? "bg-violet-500/10 text-violet-500"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/[0.05] dark:text-slate-400 dark:hover:bg-white/[0.1]"
                  }`}
                  title="Deep Thinking"
                >
                  <Lightbulb className="h-4 w-4" strokeWidth={2.2} />
                </button>

                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/[0.05] dark:text-slate-400 dark:hover:bg-white/[0.1]"
                  title="More options"
                >
                  <Ellipsis className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={(!inputMessage.trim() && !stagedAttachment) || sending}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-slate-800 disabled:opacity-30 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowUp className="h-4.5 w-4.5" strokeWidth={2.6} />
                )}
              </button>
            </div>
          </div>
        </footer>
      </main>

      {/* ── DESKTOP RIGHT RAIL COLUMN (Wired EXACTLY like Home & Profile Page) ── */}
      <aside className="hidden h-full w-[300px] shrink-0 overflow-y-auto border-l border-slate-200/80 px-4 py-4 dark:border-white/[0.06] lg:block xl:w-[336px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="space-y-3">
          {/* Card 1: Recent Conversations */}
          <RailSection
            icon={Clock}
            title="Recent Conversations"
            action={
              <button
                type="button"
                onClick={handleNewChat}
                className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
                title="New Chat"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
              </button>
            }
          >
            <div className="space-y-1">
              {sessions.length === 0 ? (
                <p className="rounded-[10px] bg-slate-50 px-3 py-3 text-[12px] leading-5 text-slate-400 dark:bg-white/[0.03] dark:text-slate-600">
                  No conversation history yet.
                </p>
              ) : (
                sessions.map((s) => {
                  const active = currentSessionId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSessionFromHistory(s.id)}
                      className={`flex w-full flex-col items-start rounded-[10px] px-2.5 py-2 text-left transition ${
                        active
                          ? "bg-slate-100 font-bold text-slate-900 dark:bg-white/[0.08] dark:text-white"
                          : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-bold">
                          {s.title}
                        </span>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-400 dark:text-slate-500">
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
          </RailSection>

          {/* Card 2: Sage Quick Tools */}
          <RailSection icon={Sparkles} title="Sage Tools">
            <div className="space-y-1.5">
              {CANNED_PROMPTS.map((prompt) => (
                <button
                  key={prompt.label}
                  type="button"
                  onClick={() => handleSend(prompt.prompt)}
                  className="flex w-full items-center justify-between rounded-[10px] border border-slate-200/80 bg-slate-50 px-3 py-2 text-left transition hover:border-violet-500/40 hover:bg-slate-100 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-violet-500/40 dark:hover:bg-white/[0.06]"
                >
                  <span className="text-[12px] font-bold text-slate-800 dark:text-slate-200">
                    {prompt.label}
                  </span>
                  <Plus className="h-3.5 w-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          </RailSection>
        </div>
      </aside>

      {/* ── MOBILE RIGHT SIDEBAR DRAWER ── */}
      {mobileDrawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Right Drawer Container */}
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
