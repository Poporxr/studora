"use client";

import Link from "next/link";
import { openStudentDocument } from "@/lib/student-document-viewer";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Clock,
  Copy,
  Drone,
  FileText,
  Globe,
  Lightbulb,
  Paperclip,
  Plus,
  RefreshCw,
  Square,
  ThumbsDown,
  ThumbsUp,
  X,
  TextAlignEnd
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useStudentMobileNavVisibility } from "../_components/use-student-mobile-nav-visibility";
import { StudentSageChatMarkdown } from "../_components/tools/sage/student-sage-markdown";
import { consumeNdjsonTextStream } from "../_components/tools/shared/consume-text-stream";
import dynamic from "next/dynamic";
import { readSageError, sageClientError, type SageClientError } from "@/lib/sage-client-error";
import type { SageResponseMode } from "@/lib/sage-response-modes";
import { StudentSageThinking } from "../_components/tools/sage/student-sage-thinking";
import { SageAccessBanner } from "./sage-access-banner";

const StudentSageAttachments = dynamic(
  () => import("../_components/tools/sage/student-sage-attachments").then(mod => mod.StudentSageAttachments),
  { ssr: false },
);

type SageAttachment = {
  id: string;
  title: string;
  text?: string;
  category?: string;
  fileUrl?: string | null;
  mimeType?: string | null;
  pages?: string;
  persistedSessionId?: string | null;
  size?: string;
  thumbnailUrl?: string | null;
  temporarySessionId?: string | null;
};

type SageMessage = {
  id: string;
  role: "user" | "ai";
  text: string;
  attachment?: SageAttachment | null;
  streaming?: boolean;
  mode?: SageResponseMode;
};

type SageSessionSummary = {
  id: string;
  title: string;
  isGeneral: boolean;
  lastMessage: string | null;
  updatedAt: string;
};

const CANNED_PROMPTS = [
  "Summarize this",
  "Make a quiz",
  "Create flashcards",
  "Explain simply",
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
  "aria-label": label,
  onClick,
  active = false,
  disabled = false,
}: {
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
  "aria-label": string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className="flex h-8 w-8 items-center justify-center rounded-[10px] text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-slate-300"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      style={active ? { color: "var(--student-accent)", background: "var(--student-accent-soft)" } : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function SageClient({
  initialSessionId,
  initialResourceId,
  initialPrompt = "",
  embedded = false,
  onClose,
}: {
  initialSessionId?: string;
  initialResourceId?: string;
  initialPrompt?: string;
  embedded?: boolean;
  onClose?: () => void;
}) {
  useStudentMobileNavVisibility(!embedded);

  const [sessions, setSessions] = useState<SageSessionSummary[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(initialSessionId ?? null);
  const [currentTemporarySessionId, setCurrentTemporarySessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SageMessage[]>([]);
  const [sessionTitle, setSessionTitle] = useState("Sage");
  const [documentSubTitle, setDocumentSubTitle] = useState<string | null>("Ask questions from your uploaded document");

  const [mode, setMode] = useState<SageResponseMode>("standard");
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState(initialPrompt);
  const [stagedAttachment, setStagedAttachment] = useState<SageAttachment | null>(null);

  const [sending, setSending] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Upload state
  const [temporaryPdfStatus, setTemporaryPdfStatus] = useState<"idle" | "uploading" | "processing" | "preparing" | "ready" | "failed">("idle");
  const [temporaryPdfProgress, setTemporaryPdfProgress] = useState(0);
  const [temporaryPdfError, setTemporaryPdfError] = useState<string | null>(null);
  const [uploadFileName, setUploadFileName] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const [resourceLoading, setResourceLoading] = useState(Boolean(initialResourceId && !initialSessionId));
  const [requestError, setRequestError] = useState<SageClientError | null>(null);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [resourceAttempt, setResourceAttempt] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(96, Math.max(24, textarea.scrollHeight))}px`;
  }, [inputMessage]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamAbortControllerRef = useRef<AbortController | null>(null);
  const preparationRequestRef = useRef(0);
  const mountedRef = useRef(true);
  const sendInFlightRef = useRef(false);
  const uploadControllerRef = useRef<AbortController | null>(null);
  const sendRequestRef = useRef(0);
  const followStreamRef = useRef(true);

  useEffect(() => {
    if (!embedded || mobileDrawerOpen) void fetchSessions();
  }, [embedded, mobileDrawerOpen]);

  useEffect(() => {
    if (initialSessionId) {
      loadSession(initialSessionId);
    }
  }, [initialSessionId]);

  useEffect(() => {
    if (!initialResourceId || initialSessionId) return;

    let cancelled = false;
    const controller = new AbortController();
    const loadingTimer = window.setTimeout(() => {
      if (cancelled) return;
      setResourceLoading(true);
      setResourceError(null);
      setStagedAttachment({
        category: "Opening resource...",
        id: initialResourceId,
        title: "Opening resource",
      });
    }, 0);

    async function loadInitialResourceSession() {
      try {
        const res = await fetch("/api/sage/session", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId: initialResourceId }),
        });
        if (!res.ok) {
          const error = await readSageError(res);
          if (!cancelled) setRequestError(error);
          throw new Error(error.message);
        }
        const data = await res.json();
        if (cancelled) return;
        setCurrentSessionId(data.session.id);
        setCurrentTemporarySessionId(data.session.temporaryContextId ?? null);
        setMessages(data.messages ?? []);
        setDocumentSubTitle(data.session.title || data.resource?.title || "Resource session");
        setStagedAttachment(
          (data.messages ?? []).length === 0 && data.resource
            ? {
                category: data.resource.category,
                fileUrl: data.resource.fileUrl,
                id: data.resource.id,
                mimeType: data.resource.mimeType,
                pages: data.resource.pages,
                size: data.resource.size,
                thumbnailUrl: data.resource.thumbnailUrl ?? null,
                title: data.resource.title,
              }
            : null,
        );
      } catch (error) {
        if (!cancelled) setResourceError(error instanceof Error ? error.message : "Could not open Sage.");
      } finally {
        if (!cancelled) setResourceLoading(false);
      }
    }

    loadInitialResourceSession();

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(loadingTimer);
    };
  }, [initialResourceId, initialSessionId, resourceAttempt]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      streamAbortControllerRef.current?.abort();
      preparationRequestRef.current += 1;
      uploadControllerRef.current?.abort();
      sendRequestRef.current += 1;
    };
  }, []);



  useEffect(() => {
    const container = messagesScrollRef.current;
    if (container && followStreamRef.current) container.scrollTo({ top: container.scrollHeight, behavior: "auto" });
  }, [messages.length, sending]);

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

  async function loadSession(sessionId: string) {
    try {
      const loadId = sendRequestRef.current;
      const res = await fetch("/api/sage/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      if (res.ok) {
        const data = await res.json();
        if (!mountedRef.current || loadId !== sendRequestRef.current) return;
        setCurrentSessionId(data.session.id);
        setCurrentTemporarySessionId(data.session.temporaryContextId ?? null);
        setSessionTitle("Sage");
        setDocumentSubTitle(data.session.isGeneral ? "Ask questions from your uploaded document" : (data.session.title || "Resource session"));
        setMessages(data.messages ?? []);
      } else {
        setRequestError(await readSageError(res));
      }
    } catch {
      setRequestError(sageClientError("Couldn't load this conversation. Check your connection and try again."));
    }
  }

  function handleNewChat() {
    sendRequestRef.current += 1;
    sendInFlightRef.current = false;
    preparationRequestRef.current += 1;
    uploadControllerRef.current?.abort();
    streamAbortControllerRef.current?.abort();
    streamAbortControllerRef.current = null;
    setCurrentSessionId(null);
    setCurrentTemporarySessionId(null);
    setRequestError(null);
    setResourceError(null);
    setMessages([]);
    setSessionTitle("Sage");
    setDocumentSubTitle("Ask questions from your uploaded document");
    setStagedAttachment(null);
    setTemporaryPdfStatus("idle");
    setUploadFileName("");
    setMobileDrawerOpen(false);
    setSending(false);
  }

  function selectSessionFromHistory(sessionId: string) {
    handleNewChat();
    loadSession(sessionId);
  }

  async function prepareTemporaryPdf(file: File) {
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
      setRequestError(sageClientError("Only PDF files are supported."));
      return;
    }
    if (file.size > 20 * 1024 * 1024) { setRequestError(sageClientError("File exceeds the 20MB upload limit.")); return; }
    const requestId = preparationRequestRef.current + 1;
    preparationRequestRef.current = requestId;
    uploadControllerRef.current?.abort();
    const uploadController = new AbortController();
    uploadControllerRef.current = uploadController;
    setTemporaryPdfStatus("uploading");
    setTemporaryPdfProgress(0);
    setTemporaryPdfError(null);
    setStagedAttachment(null);
    setUploadFileName(file.name);

    try {
      const { extractTemporaryPdfText } = await import("../_components/tools/shared/temporary-pdf-extraction");
      const extracted = await extractTemporaryPdfText({ file, source: "sage-upload", signal: uploadController.signal,
        onProgress: progress => { if (preparationRequestRef.current === requestId) setTemporaryPdfProgress(progress); },
        onStage: stage => { if (preparationRequestRef.current === requestId) setTemporaryPdfStatus(stage); },
      });
      if (preparationRequestRef.current !== requestId) return;
      if (!extracted.sessionId || !extracted.persistedSessionId) throw new Error("This PDF could not be prepared. Please retry the upload.");
      setStagedAttachment({
        id: `local-${Date.now()}`,
        persistedSessionId: extracted.persistedSessionId,
        temporarySessionId: extracted.sessionId,
        title: file.name.replace(/\.[^.]+$/, ""),
        pages: extracted.pageCount ? `${extracted.pageCount} pages` : undefined,
      });
      setTemporaryPdfStatus("ready");
      setTemporaryPdfProgress(100);
    } catch (error) {
      if (preparationRequestRef.current !== requestId || uploadController.signal.aborted) return;
      setTemporaryPdfStatus("failed");
      setTemporaryPdfProgress(0);
      const message = error instanceof Error ? error.message : "Could not process PDF.";
      setTemporaryPdfError(message);
      setRequestError(sageClientError(message));
    } finally {
      if (uploadControllerRef.current === uploadController) uploadControllerRef.current = null;
    }
  }

  function handleStopStreaming() {
    sendRequestRef.current += 1;
    sendInFlightRef.current = false;
    streamAbortControllerRef.current?.abort();
    streamAbortControllerRef.current = null;
    setSending(false);
    setMessages((current) =>
      current.map((msg) => (msg.streaming ? { ...msg, streaming: false } : msg))
    );
  }

  async function handleSend(textToSend?: string) {
    const text = (textToSend ?? inputMessage).trim();
    if (text && text.length < 2) { setRequestError(sageClientError("Enter at least two characters.")); return; }
    if ((!text && !stagedAttachment) || sending || sendInFlightRef.current || resourceLoading || resourceError) return;

    if (temporaryPdfStatus !== "idle" && temporaryPdfStatus !== "ready") return;
    if (mode === "research" && (currentTemporarySessionId || stagedAttachment?.temporarySessionId)) {
      setRequestError(sageClientError("Research searches the internet. To ask about this PDF, switch to Study mode."));
      return;
    }
    const requestId = ++sendRequestRef.current;
    const controller = new AbortController();
    streamAbortControllerRef.current = controller;
    const isCurrent = () => mountedRef.current && requestId === sendRequestRef.current && !controller.signal.aborted;
    sendInFlightRef.current = true;
    setSending(true);
    setRequestError(null);
    const userMsgText = text || (stagedAttachment ? `Tell me about ${stagedAttachment.title}` : "");
    const userMsg: SageMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: userMsgText,
      attachment: stagedAttachment,
    };
    const tempAiId = `ai-${Date.now()}`;
    const aiPlaceholder: SageMessage = { id: tempAiId, role: "ai", text: "", streaming: true, mode };

    followStreamRef.current = true;
    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    setInputMessage("");
    setStagedAttachment(null);
    setSending(true);


    try {
    let activeSessionId = currentSessionId;
    let activeTemporarySessionId = currentTemporarySessionId;

    if (stagedAttachment?.temporarySessionId && stagedAttachment.persistedSessionId) {
      activeSessionId = stagedAttachment.persistedSessionId;
      activeTemporarySessionId = stagedAttachment.temporarySessionId;
      setCurrentSessionId(stagedAttachment.persistedSessionId);
      setCurrentTemporarySessionId(stagedAttachment.temporarySessionId);
    }

    // Only start a general/resource session when the first non-temporary message is sent
    if (!activeSessionId && !activeTemporarySessionId) {
      try {
        const res = await fetch("/api/sage/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId: stagedAttachment?.temporarySessionId ? undefined : stagedAttachment?.id }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          if (!isCurrent()) return;
          activeSessionId = data.session.id;
          setCurrentSessionId(data.session.id);
          setDocumentSubTitle(data.session.isGeneral ? "Your study assistant" : data.session.title || stagedAttachment?.title || "Document chat");
        } else {
          const error = await readSageError(res);
          if (!isCurrent()) return;
          if (isCurrent()) { setRequestError(error); setMessages(previous => previous.filter(message => message.id !== userMsg.id && message.id !== tempAiId)); setInputMessage(userMsgText); setStagedAttachment(userMsg.attachment ?? null); }
          return;
        }
      } catch {
        if (isCurrent()) { setRequestError(sageClientError("Couldn't connect to Sage. Check your connection and try again.")); setMessages(previous => previous.filter(message => message.id !== userMsg.id && message.id !== tempAiId)); setInputMessage(userMsgText); setStagedAttachment(userMsg.attachment ?? null); }
        return;
      }
    }

    if (!activeSessionId || !isCurrent()) return;

    try {
      const res = activeTemporarySessionId
        ? await fetch("/api/student/tools/sage/temporary-messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: stagedAttachment?.title ?? sessionTitle,
              message: userMsgText,
              mode,
              persistedSessionId: activeSessionId,
              recentMessages: messages.filter(message => message.text.trim()).slice(-6).map((message) => ({
                role: message.role,
                text: message.text.slice(0, 2000),
              })),
              sessionId: activeTemporarySessionId,
            }),
            signal: controller.signal,
          })
        : await fetch(`/api/sage/sessions/${activeSessionId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsgText, mode }),
        signal: controller.signal,
      });

      if (!isCurrent()) return;
      if (!res.ok) {
        const error = await readSageError(res);
          if (!isCurrent()) return;
        setRequestError(error);
        setMessages(prev => prev.filter(message => message.id !== tempAiId && message.id !== userMsg.id));
        setInputMessage(userMsgText);
        setStagedAttachment(userMsg.attachment ?? null);
        setSending(false);
        return;
      }

      let accumulated = "";
      let flushTimer: ReturnType<typeof setTimeout> | null = null;
      const flush = () => {
        flushTimer = null;
        if (!isCurrent()) return;
        const text = accumulated;
        setMessages(prev => prev.map(message => message.id === tempAiId ? { ...message, text } : message));
        const container = messagesScrollRef.current;
        if (container && followStreamRef.current) requestAnimationFrame(() => {
          if (isCurrent() && followStreamRef.current) container.scrollTop = container.scrollHeight;
        });
      };
      try {
        const result = await consumeNdjsonTextStream(res, delta => {
          const first = !accumulated;
          accumulated += delta;
          if (first) flush();
          else if (!flushTimer) flushTimer = setTimeout(flush, 40);
        });
        if (!isCurrent()) return;
        setMessages(prev => prev.map(message => message.id === tempAiId ? { ...message, text: result.text || accumulated, streaming: false } : message));
        if (result.error) setRequestError(sageClientError("The answer arrived but could not be saved. Copy it before leaving this chat."));
      } finally {
        if (flushTimer) clearTimeout(flushTimer);
        if (isCurrent() && accumulated) setMessages(prev => prev.map(message => message.id === tempAiId && message.streaming ? { ...message, text: accumulated } : message));
      }
      if (!embedded || mobileDrawerOpen) void fetchSessions();
    } catch (err: unknown) {
      if (isCurrent() && (!(err instanceof Error) || err.name !== "AbortError")) {
        setRequestError(sageClientError("The connection was interrupted. You can retry your question."));
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAiId
              ? { ...m, text: m.text || "Network connection error. Please try again.", streaming: false }
              : m,
          ),
        );
      }
    } finally {
      if (requestId === sendRequestRef.current) { setSending(false); streamAbortControllerRef.current = null; }
    }
    } finally {
      if (requestId === sendRequestRef.current) { sendInFlightRef.current = false; setSending(false); streamAbortControllerRef.current = null; }
    }
  }

  function handleRegenerate(messageId: string) {
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;
    const priorUserMsg = [...messages.slice(0, idx)].reverse().find((m) => m.role === "user");
    if (!priorUserMsg) return;

    handleSend(priorUserMsg.text);
  }

  async function copyText(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(id);
      window.setTimeout(() => setCopiedMessageId(null), 1400);
    } catch {
      setCopiedMessageId(null);
    }
  }

  return (
    <div className={embedded ? "relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[#f5f5f5] text-[var(--student-text)] dark:bg-[#0d0d0d]" : "fixed inset-x-0 top-0 z-40 flex h-dvh flex-col overflow-hidden bg-[#f5f5f5] text-[var(--student-text)] dark:bg-[#0d0d0d] md:left-[96px] lg:left-[264px]"}>
      {attachmentsOpen ? <StudentSageAttachments onClose={() => setAttachmentsOpen(false)} onDevice={() => { fileInputRef.current?.click(); setAttachmentsOpen(false); }} onSelect={document => { handleNewChat(); setStagedAttachment(document); setAttachmentsOpen(false); }} /> : null}
      {/* ── SAGE HEADER ── */}
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-3 dark:border-white/[0.06] dark:bg-[#111]">
        <div className="flex w-[40px] items-center justify-start">
          {embedded ? <button type="button" onClick={onClose} aria-label="Close Sage" className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"><X className="h-4 w-4" /></button> : (
          <Link
            href="/student/home"
            aria-label="Back to Sage history"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-slate-400 transition hover:bg-black/5 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.07] dark:hover:text-slate-300"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
          </Link>
          )}
        </div>

        {/* Title */}
        <div className="mx-3 min-w-0 flex-1 text-center">
          <p className="truncate text-[13px] font-black text-slate-950 dark:text-slate-100 md:text-[14px]">
            {sessionTitle}
          </p>
          <p className="mx-auto mt-0.5 max-w-[360px] truncate text-[11px] font-semibold text-slate-400 dark:text-slate-600">
            {documentSubTitle}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Mobile Right Rail Toggle */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open Sage history"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-slate-400 transition hover:bg-black/5 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.07] dark:hover:text-slate-300 ${embedded ? "" : "lg:hidden"}`}
          >
            <TextAlignEnd className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      </header>

      {/* ── MAIN BODY WITH RIGHT RAIL LAYOUT ── */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="mx-auto flex h-full w-full max-w-[1180px] xl:max-w-[1280px]">
          {/* ── CENTER CHAT COLUMN ── */}
          <main className={`flex min-w-0 flex-1 flex-col ${embedded ? "" : "md:border-x md:border-slate-200/80 dark:md:border-white/[0.06]"}`}>
            
            {requestError && <SageAccessBanner error={requestError} onClose={() => setRequestError(null)} onStudy={mode === "research" && requestError.message.includes("switch to Study") ? () => { setMode("study"); setRequestError(null); } : undefined} />}
            {/* Messages Feed */}
            <div ref={messagesScrollRef} onScroll={event => { const el = event.currentTarget; followStreamRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className={`no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain ${embedded ? "px-3" : "px-3 sm:px-4"}`}>
              <div className="mx-auto flex min-h-full w-full max-w-[840px] flex-col xl:max-w-[920px]">
                {messages.length === 0 ? (
                  /* Empty state (Exactly Sage) */
                  <div className={`flex flex-1 flex-col items-start justify-center px-0 py-8 ${embedded ? "min-h-40" : "min-h-[calc(100dvh-240px)]"}`}>
                    <h1 className={`font-black tracking-[-0.02em] text-slate-950 dark:text-slate-50 ${embedded ? "text-[22px]" : "text-[24px] sm:text-[28px]"}`}>
                      What can I help with?
                    </h1>
                    <div className="mt-5 grid w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                      {CANNED_PROMPTS.map((sq) => (
                        <button
                          key={sq}
                          type="button"
                          onClick={() => handleSend(sq)}
                          className="inline-flex min-h-9 min-w-0 items-center justify-center rounded-[10px] border border-slate-200/80 bg-white px-3 text-center text-[12px] font-bold text-slate-700 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-white/[0.06] dark:bg-[#1a1a1a] dark:text-slate-300 dark:hover:border-violet-500/30 dark:hover:bg-violet-500/10 dark:hover:text-violet-300 sm:px-3.5 sm:text-[12.5px]"
                        >
                          {sq}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Message Feed */
                  <div className="flex-1 py-3 space-y-4">
                    {messages.map((m) => {
                      const isUser = m.role === "user";
                      return (
                        <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                          {/* Staged Document Attachment Card */}
                          {m.attachment ? (
                            <Link
                              href={`/student/home?document=${m.attachment.id}`}
                              className="mb-2 block max-w-[280px] overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-3 shadow-sm transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-white/[0.06] dark:bg-[#141416] dark:hover:border-violet-500/30 dark:hover:bg-violet-500/10"
                            >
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
                            </Link>
                          ) : null}

                          {/* Message Content */}
                          {isUser ? (
                            <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-md px-3 py-2 bg-slate-200/80 dark:bg-white/[0.08] text-slate-900 dark:text-white font-medium text-[15px] leading-relaxed">
                              {m.text}
                            </div>
                          ) : (
                            <div className="w-full max-w-full">
                              <div className="text-[15px] leading-relaxed text-[var(--student-text)]">
                                {m.text ? (
                                  <StudentSageChatMarkdown text={m.text} streaming={m.streaming} />
                                ) : m.streaming ? (
                                  <StudentSageThinking mode={m.mode ?? mode} />
                                ) : <p className="text-xs text-slate-500">Response stopped</p>}
                              </div>

                              {/* In-Session Action Bar */}
                              {m.text && !m.streaming ? (
                                <div className="mt-1 flex items-center gap-0.5 text-slate-400 dark:text-slate-500">
                                  <ActionIconButton onClick={() => copyText(m.text, m.id)} aria-label="Copy message">
                                    {copiedMessageId === m.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" strokeWidth={2.2} />}
                                  </ActionIconButton>
                                  <ActionIconButton aria-label="Helpful">
                                    <ThumbsUp className="h-3 w-3" strokeWidth={2.2} />
                                  </ActionIconButton>
                                  <ActionIconButton aria-label="Not helpful">
                                    <ThumbsDown className="h-3 w-3" strokeWidth={2.2} />
                                  </ActionIconButton>
                                  <ActionIconButton aria-label="Regenerate answer" onClick={() => handleRegenerate(m.id)}>
                                    <RefreshCw className="h-3 w-3" strokeWidth={2.2} />
                                  </ActionIconButton>
                                </div>
                              ) : null}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>
            </div>

            {/* Input Composer (Exact Sage UI) */}
            <footer className="shrink-0 p-2 bg-[#f5f5f5] dark:bg-[#0d0d0d] px-3 sm:px-4 border-t border-slate-200/80 dark:border-white/[0.06]">
              <div className="mx-auto w-full max-w-[840px] xl:max-w-[920px]">
                
                {/* Input card */}
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow focus-within:shadow-[0_6px_28px_rgba(0,0,0,0.11)] dark:border-white/[0.07] dark:bg-[#1a1a1a] dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)]">
                  {/* Hidden file input */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="application/pdf"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        prepareTemporaryPdf(e.target.files[0]);
                      }
                      e.target.value = "";
                    }}
                  />

                  {/* Staged Attachment inside Composer */}
                  {(stagedAttachment || temporaryPdfStatus !== "idle") ? (
                    <div className="px-3 pt-2 pb-1">
                      <div
                        role={stagedAttachment?.id && !stagedAttachment.temporarySessionId ? "button" : undefined}
                        tabIndex={stagedAttachment?.id && !stagedAttachment.temporarySessionId ? 0 : undefined}
                        onClick={() => {
                          if (stagedAttachment?.id && !stagedAttachment.temporarySessionId) {
                            openStudentDocument(stagedAttachment.id);
                          }
                        }}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (
                            stagedAttachment?.id &&
                            !stagedAttachment.temporarySessionId &&
                            (event.key === "Enter" || event.key === " ")
                          ) {
                            event.preventDefault();
                            openStudentDocument(stagedAttachment.id);
                          }
                        }}
                        className="relative inline-flex max-w-[280px] items-center gap-3 overflow-hidden rounded-[14px] border border-slate-200/80 bg-slate-50 p-1.5 pr-3 shadow-sm transition hover:border-violet-300 hover:bg-violet-50/50 dark:border-white/[0.06] dark:bg-white/[0.05] dark:hover:border-violet-500/30 dark:hover:bg-violet-500/10"
                      >
                        <div className="relative flex h-[54px] w-[42px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-slate-200/60 dark:bg-white/[0.08]">
                          <FileText className="h-5 w-5 text-slate-400" />
                          {temporaryPdfStatus !== "idle" && temporaryPdfStatus !== "ready" && (
                            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
                              {temporaryPdfStatus === "failed" ? (
                                <X className="h-5 w-5 text-red-400" />
                              ) : (
                                <RefreshCw className="h-4 w-4 animate-spin text-white" />
                              )}
                            </div>
                          )}
                        </div>
                        
                        <div className="flex min-w-0 flex-1 flex-col justify-center pr-6">
                          <span className="truncate text-[12.5px] font-bold text-slate-700 dark:text-slate-200">
                            {stagedAttachment ? stagedAttachment.title : uploadFileName || "Document"}
                          </span>
                          <span className="mt-0.5 truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {temporaryPdfStatus !== "idle" && temporaryPdfStatus !== "ready" 
                              ? temporaryPdfStatus === "uploading" ? `Uploading ${temporaryPdfProgress}%` : "Reading PDF..."
                              : stagedAttachment?.pages || stagedAttachment?.size || stagedAttachment?.category || "PDF Document"}
                          </span>
                        </div>
                        
                        <button
                          type="button"
                          aria-label="Remove attachment"
                          onClick={(event) => {
                            event.stopPropagation();
                            preparationRequestRef.current += 1;
                            uploadControllerRef.current?.abort();
                            setStagedAttachment(null);
                            setTemporaryPdfStatus("idle");
                            setUploadFileName("");
                            setTemporaryPdfError(null);
                          }}
                          className="absolute right-1.5 top-1.5 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-slate-200/80 text-slate-500 transition hover:bg-slate-300 dark:bg-white/[0.12] dark:text-slate-300 dark:hover:bg-white/[0.2]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      {temporaryPdfError && (
                        <p className="mt-1 text-[11px] font-medium text-red-500">{temporaryPdfError}</p>
                      )}
                    </div>
                  ) : null}

                  {resourceLoading ? <p role="status" className="px-4 pt-2 text-xs text-slate-500">Opening document...</p> : null}
                  {resourceError ? <div role="alert" className="px-4 pt-2 text-xs text-red-500">{resourceError} <button type="button" onClick={() => setResourceAttempt((attempt) => attempt + 1)} className="min-h-8 font-semibold underline">Retry</button></div> : null}

                  {/* Textarea */}
                  <div className={`px-3 ${(stagedAttachment || temporaryPdfStatus !== "idle") ? "pt-1" : "pt-2"}`}>
                    <textarea
                      ref={textareaRef}
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder={stagedAttachment ? "Add a question, or send as-is" : mode === "research" ? "Ask with research" : mode === "study" ? "Ask in study mode" : "Ask anything"}
                      maxLength={1000}
                      rows={1}
                      className="max-h-[96px] min-h-[24px] w-full resize-none bg-transparent text-[14px] font-medium leading-6 text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-600"
                    />
                  </div>

                  {/* Toolbar row */}
                  <div className="flex items-center gap-1 px-2 pb-1.5 pt-0.5">
                    {/* Tool icons */}
                    <div className="flex items-center gap-0.5">
                      <ToolIconButton aria-label="Attach file" disabled={sending || resourceLoading || temporaryPdfStatus === "uploading" || temporaryPdfStatus === "processing"} onClick={() => setAttachmentsOpen(true)}>
                        <Paperclip className="h-4 w-4" strokeWidth={1.8} />
                      </ToolIconButton>
                      <ToolIconButton aria-label="Research mode" active={mode === "research"} disabled={sending} onClick={() => setMode(mode === "research" ? "standard" : "research")}><Globe className="h-4 w-4" /></ToolIconButton>
                      <ToolIconButton aria-label="Study mode" active={mode === "study"} disabled={sending} onClick={() => setMode(mode === "study" ? "standard" : "study")}><Lightbulb className="h-4 w-4" /></ToolIconButton>
                    </div>

                  {mode !== "standard" ? <button type="button" disabled={sending} onClick={() => setMode("standard")} className="ml-1 inline-flex h-6 items-center gap-2 rounded-md bg-[var(--student-accent-soft)] px-2 text-[11px] font-semibold text-[var(--student-accent)]">{mode === "study" ? "Study" : "Research"}<X size={12} /></button> : null}
                    {/* Send / Stop button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (sending) { handleStopStreaming(); return; }
                        handleSend();
                      }}
                      aria-label={sending ? "Stop response" : "Send message"}
                      disabled={!sending && (resourceLoading || Boolean(resourceError) || (temporaryPdfStatus !== "idle" && temporaryPdfStatus !== "ready") || (!inputMessage.trim() && !stagedAttachment))}
                      className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-slate-950 text-white shadow-[0_2px_8px_rgba(0,0,0,0.18)] transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                    >
                      {sending ? (
                        <Square className="h-3 w-3 fill-current" strokeWidth={0} />
                      ) : (
                        <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
                      )}
                    </button>
                  </div>
                </div>
                
                {/* Disclaimer */}
                <p className="mt-2 hidden text-center text-[10.5px] font-medium leading-none text-slate-400 dark:text-slate-600 min-[380px]:block sm:text-[11px]">
                  AI can make mistakes. Please double-check responses.
                </p>
              </div>
            </footer>
          </main>

          {/* ── DESKTOP RIGHT RAIL ── */}
          {!embedded ? <aside className="hidden h-full w-[300px] shrink-0 overflow-y-auto px-4 py-4 lg:block xl:w-[336px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="space-y-3">
              {/* Card 1: Recent Conversations */}
              <RailSection
                icon={Clock}
                title="Recent Conversations"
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

              {/* Card 2: Sage Capabilities */}
              <RailSection icon={Drone} title="Sage Tools">
                <div className="space-y-1.5">
                  {CANNED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="flex w-full items-center justify-between rounded-[10px] border border-slate-200/80 bg-slate-50 px-3 py-2 text-left transition hover:border-violet-500/40 hover:bg-slate-100 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-violet-500/40 dark:hover:bg-white/[0.06]"
                    >
                      <span className="text-[12px] font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                        {prompt}
                      </span>
                      <Plus className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              </RailSection>
            </div>
          </aside> : null}
        </div>
      </div>

      {/* ── MOBILE RIGHT SIDEBAR DRAWER ── */}
      {mobileDrawerOpen ? (
        <div className={embedded ? "absolute inset-0 z-50" : "fixed inset-0 z-50 lg:hidden"}>
          {/* Backdrop Overlay */}
          <div
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Right Drawer Container */}
          <div className="absolute inset-y-0 right-0 z-50 flex w-[300px] max-w-[85vw] flex-col border-l border-slate-200/80 bg-white p-4 shadow-2xl dark:border-white/[0.06] dark:bg-[#141416]">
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
