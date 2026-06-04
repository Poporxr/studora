"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";

import { useStudentMobileNavVisibility } from "../../use-student-mobile-nav-visibility";
import { MAX_USAGE } from "./student-pdf-chat-constants";
import { PdfChatHero } from "./student-pdf-chat-hero";
import { ChatSessionView } from "./student-pdf-chat-session-view";
import { StartChatSection } from "./student-pdf-chat-start-section";
import { PdfUploadSection } from "./student-pdf-chat-upload-section";
import type { ChatMessage } from "./student-pdf-chat-types";

export function StudentPdfChatWorkspace({
  initialResourceId,
  initialUploadedDocumentId,
  onStandaloneChange,
}: {
  initialResourceId?: string | null;
  initialUploadedDocumentId?: string | null;
  onStandaloneChange?: (active: boolean) => void;
}) {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usage, setUsage] = useState(2);
  const [chatStarted, setChatStarted] = useState(Boolean(initialResourceId));
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [resourceTitle, setResourceTitle] = useState<string | null>(null);
  const [resourceFileName, setResourceFileName] = useState<string | null>(null);
  const [resourceLoading, setResourceLoading] = useState(Boolean(initialResourceId));
  const [resourceError, setResourceError] = useState<string | null>(null);
  const revealTimerRef = useRef<number | null>(null);

  const resourceMode = Boolean(initialResourceId);
  const canStart = resourceMode ? Boolean(sessionId) : Boolean(pdfFile);
  useStudentMobileNavVisibility(chatStarted, onStandaloneChange, chatStarted);

  const stopReveal = () => {
    if (revealTimerRef.current) {
      window.clearInterval(revealTimerRef.current);
      revealTimerRef.current = null;
    }

    setMessages((current) =>
      current.map((message) =>
        message.streaming ? { ...message, streaming: false } : message,
      ),
    );
    setIsSending(false);
  };

  useEffect(() => {
    if (!initialResourceId) return;

    let cancelled = false;

    async function startResourceSession() {
      setResourceLoading(true);
      setResourceError(null);

      try {
        const response = await fetch(
          "/api/student/tools/pdf-chat/sessions",
          {
            body: JSON.stringify({
              resourceId: initialResourceId,
              ...(initialUploadedDocumentId
                ? { uploadedDocumentId: initialUploadedDocumentId }
                : {}),
            }),
            cache: "no-store",
            headers: { "Content-Type": "application/json" },
            method: "POST",
          },
        );
        const data = (await response.json().catch(() => null)) as
          | {
              error?: string;
              messages: ChatMessage[];
              resource: {
                fileName: string;
                title: string;
              };
              session: {
                id: string;
              };
            }
          | null;

        if (!response.ok || !data) {
          throw new Error(data?.error ?? "Could not open this resource with PDF Chat.");
        }

        if (cancelled) return;

        setSessionId(data.session.id);
        setMessages(data.messages);
        setResourceTitle(data.resource.title);
        setResourceFileName(data.resource.fileName);
        setChatStarted(true);
        setUsage(data.messages.filter((message) => message.role === "user").length);
      } catch (error) {
        if (!cancelled) {
          setResourceError(
            error instanceof Error
              ? error.message
              : "Could not open this resource with PDF Chat.",
          );
          setChatStarted(false);
        }
      } finally {
        if (!cancelled) {
          setResourceLoading(false);
        }
      }
    }

    void startResourceSession();

    return () => {
      cancelled = true;
      stopReveal();
    };
  }, [initialResourceId, initialUploadedDocumentId]);

  const handleFile = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

  const handleSend = async (text?: string) => {
    const nextQuestion = (text ?? question).trim();
    if (!nextQuestion || usage >= MAX_USAGE || isSending) return;

    setMessages((current) => [...current, { role: "user", text: nextQuestion }]);
    setQuestion("");
    setIsSending(true);

    try {
      if (!sessionId) {
        await new Promise((resolve) => window.setTimeout(resolve, 700));
        revealAnswer(
          `Direct PDF upload chat is not wired yet. Open a prepared resource with PDF Chat to ask questions from its saved chunks.`,
        );
        return;
      }

      const response = await fetch("/api/student/tools/pdf-chat/messages", {
        body: JSON.stringify({
          message: nextQuestion,
          sessionId,
        }),
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const data = (await response.json().catch(() => null)) as
        | {
            assistantMessage?: ChatMessage;
            error?: string;
          }
        | null;

      if (!response.ok || !data?.assistantMessage) {
        throw new Error(data?.error ?? "PDF Chat could not answer right now.");
      }

      revealAnswer(data.assistantMessage.text, data.assistantMessage.id);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "ai",
          text:
            error instanceof Error
              ? error.message
              : "PDF Chat could not answer right now.",
        },
      ]);
      setIsSending(false);
    }
    setUsage((current) => current + 1);
  };

  const revealAnswer = (answer: string, id?: string) => {
    let index = 0;
    const charsPerTick = answer.length > 1200 ? 7 : answer.length > 600 ? 5 : 3;

    setMessages((current) => [
      ...current,
      { id, role: "ai", streaming: true, text: "" },
    ]);

    revealTimerRef.current = window.setInterval(() => {
      index += charsPerTick;
      const nextText = answer.slice(0, index);
      const complete = index >= answer.length;

      setMessages((current) =>
        current.map((message, messageIndex) =>
          messageIndex === current.length - 1 && message.role === "ai"
            ? { ...message, streaming: !complete, text: complete ? answer : nextText }
            : message,
        ),
      );

      if (complete) {
        stopReveal();
      }
    }, 28);
  };

  if (resourceMode && (!sessionId || resourceLoading || resourceError)) {
    return (
      <div className="space-y-4">
        <PdfChatHero usage={usage} />
        <div className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] dark:shadow-none">
          {resourceLoading ? (
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.2} />
              </span>
              <div>
                <p className="text-[14px] font-black text-[var(--student-text)]">
                  Opening PDF Chat
                </p>
                <p className="mt-1 text-[12.5px] font-medium text-[var(--student-text-muted)]">
                  Loading the prepared resource session.
                </p>
              </div>
            </div>
          ) : null}

          {!resourceLoading && resourceError ? (
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/20">
                <AlertCircle className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-black text-[var(--student-text)]">
                  PDF Chat is not available for this resource
                </p>
                <p className="mt-1 text-[12.5px] font-medium leading-5 text-[var(--student-text-muted)]">
                  {resourceError}
                </p>
                <Link
                  href="/student/tools/pdf-chat"
                  className="mt-3 inline-flex rounded-full border border-[var(--student-border)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-text)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
                >
                  Use PDF Chat manually
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (chatStarted) {
    return (
      <ChatSessionView
        question={question}
        messages={messages}
        title={resourceTitle ?? "AI PDF Chat"}
        subtitle={resourceFileName ?? "Ask questions from your uploaded PDF"}
        isSending={isSending}
        usage={usage}
        onQuestionChange={setQuestion}
        onSend={handleSend}
        onBack={() => setChatStarted(false)}
        onClearChat={() => {
          setMessages([]);
          setQuestion("");
        }}
        onStopStreaming={stopReveal}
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
