"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";

import { useStudentMobileNavVisibility } from "../../use-student-mobile-nav-visibility";
import { MAX_USAGE } from "./student-pdf-chat-constants";
import { PdfChatHero } from "./student-pdf-chat-hero";
import { ChatSessionView } from "./student-pdf-chat-session-view";
import { StudentPdfChatSessionLoading } from "./student-pdf-chat-session-loading";
import { StartChatSection } from "./student-pdf-chat-start-section";
import { PdfUploadSection } from "./student-pdf-chat-upload-section";
import type { ChatMessage } from "./student-pdf-chat-types";
import { extractTemporaryPdfText } from "../shared/temporary-pdf-extraction";
import { consumeNdjsonTextStream } from "../shared/consume-text-stream";

type TemporaryPdfStatus =
  | "idle"
  | "uploading"
  | "processing"
  | "preparing"
  | "ready"
  | "failed";

export function StudentPdfChatWorkspace({
  backHref,
  entryMode = "manual",
  initialResourceId,
  initialSessionId,
  initialUploadedDocumentId,
  onStandaloneChange,
}: {
  backHref?: string;
  entryMode?: "manual" | "resource" | "session";
  initialResourceId?: string | null;
  initialSessionId?: string | null;
  initialUploadedDocumentId?: string | null;
  onStandaloneChange?: (active: boolean) => void;
}) {
  const router = useRouter();
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usage, setUsage] = useState(2);
  const [chatStarted, setChatStarted] = useState(Boolean(initialResourceId || initialSessionId));
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [resourceTitle, setResourceTitle] = useState<string | null>(null);
  const [resourceFileName, setResourceFileName] = useState<string | null>(null);
  const [resourceLoading, setResourceLoading] = useState(Boolean(initialResourceId || initialSessionId));
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [temporaryPdfText, setTemporaryPdfText] = useState<string | null>(null);
  const [temporaryPdfError, setTemporaryPdfError] = useState<string | null>(null);
  const [isPreparingTemporaryPdf, setIsPreparingTemporaryPdf] = useState(false);
  const [temporaryPdfStatus, setTemporaryPdfStatus] =
    useState<TemporaryPdfStatus>("idle");
  const [temporaryPdfProgress, setTemporaryPdfProgress] = useState(0);
  const streamAbortControllerRef = useRef<AbortController | null>(null);
  const preparationTimerRef = useRef<number | null>(null);
  const preparationRequestRef = useRef(0);
  // Groq/LPU inference is fast enough that real deltas can arrive faster than a
  // human can read -- a whole answer can land within a few hundred ms, which
  // looks identical to "not streaming" even though it technically is. This
  // queue lets bytes arrive as fast as the network delivers them while the UI
  // reveals them at a steady, readable typing pace.
  const pendingRevealTextRef = useRef("");
  const revealIntervalRef = useRef<number | null>(null);
  const streamDoneResultRef = useRef<{ assistantMessageId?: string; text: string } | null>(null);

  const resourceMode = entryMode === "resource";
  const sessionMode = entryMode === "session";
  const canStart = resourceMode ? Boolean(sessionId) : Boolean(temporaryPdfText);
  useStudentMobileNavVisibility(chatStarted, onStandaloneChange, chatStarted);

  const stopRevealInterval = () => {
    if (revealIntervalRef.current) {
      window.clearInterval(revealIntervalRef.current);
      revealIntervalRef.current = null;
    }
    pendingRevealTextRef.current = "";
    streamDoneResultRef.current = null;
  };

  const stopReveal = () => {
    streamAbortControllerRef.current?.abort();
    streamAbortControllerRef.current = null;
    stopRevealInterval();

    setMessages((current) =>
      current.map((message) =>
        message.streaming ? { ...message, streaming: false } : message,
      ),
    );
    setIsSending(false);
  };

  const stopPreparationProgress = () => {
    if (preparationTimerRef.current) {
      window.clearInterval(preparationTimerRef.current);
      preparationTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      streamAbortControllerRef.current?.abort();
      stopRevealInterval();

      if (preparationTimerRef.current) {
        window.clearInterval(preparationTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!initialResourceId && !initialSessionId) return;

    let cancelled = false;

    async function startSession() {
      setResourceLoading(true);
      setResourceError(null);

      try {
        const response = initialSessionId
          ? await fetch(
              `/api/student/tools/pdf-chat/sessions/${encodeURIComponent(initialSessionId)}`,
              { cache: "no-store" },
            )
          : await fetch(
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
          throw new Error(data?.error ?? "Could not open this PDF chat.");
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
              : "Could not open this PDF chat.",
          );
          setChatStarted(false);
        }
      } finally {
        if (!cancelled) {
          setResourceLoading(false);
        }
      }
    }

    void startSession();

    return () => {
      cancelled = true;
      stopReveal();
      stopPreparationProgress();
    };
  }, [initialResourceId, initialSessionId, initialUploadedDocumentId]);

  const prepareTemporaryPdf = async (file: File) => {
    const requestId = preparationRequestRef.current + 1;

    preparationRequestRef.current = requestId;
    stopPreparationProgress();
    setPdfFile(file);
    setTemporaryPdfText(null);
    setTemporaryPdfError(null);
    setTemporaryPdfStatus("uploading");
    setTemporaryPdfProgress(8);
    setIsPreparingTemporaryPdf(true);

    preparationTimerRef.current = window.setInterval(() => {
      setTemporaryPdfProgress((current) => {
        const next = Math.min(current + (current < 45 ? 7 : current < 78 ? 4 : 2), 88);

        if (next >= 76) {
          setTemporaryPdfStatus("preparing");
        } else if (next >= 34) {
          setTemporaryPdfStatus("processing");
        }

        return next;
      });
    }, 650);

    try {
      const extracted = await extractTemporaryPdfText({
        file,
        source: "pdf-chat-upload",
      });

      if (preparationRequestRef.current !== requestId) return;

      setTemporaryPdfText(extracted.text);
      setResourceTitle(file.name.replace(/\.[^.]+$/, ""));
      setResourceFileName(file.name);
      setTemporaryPdfStatus("ready");
      setTemporaryPdfProgress(100);
    } catch (error) {
      if (preparationRequestRef.current !== requestId) return;

      setTemporaryPdfStatus("failed");
      setTemporaryPdfProgress(0);
      setTemporaryPdfError(
        error instanceof Error
          ? error.message
          : "Could not prepare this PDF for chat.",
      );
    } finally {
      if (preparationRequestRef.current === requestId) {
        stopPreparationProgress();
        setIsPreparingTemporaryPdf(false);
      }
    }
  };

  const handleFile = (file: File) => {
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      void prepareTemporaryPdf(file);
      return;
    }

    setPdfFile(null);
    setTemporaryPdfText(null);
    setTemporaryPdfStatus("failed");
    setTemporaryPdfProgress(0);
    setTemporaryPdfError("Only PDF files are supported for PDF Chat.");
  };

  const revealStreamChars = (revealText: string) => {
    setMessages((current) =>
      current.map((message, index) =>
        index === current.length - 1 && message.role === "ai"
          ? { ...message, text: message.text + revealText }
          : message,
      ),
    );
  };

  const finishStreamedMessage = (finalText: string, id?: string) => {
    setMessages((current) =>
      current.map((message, index) =>
        index === current.length - 1 && message.role === "ai"
          ? { ...message, id, streaming: false, text: finalText }
          : message,
      ),
    );
    // The reveal ticker can finalize well after the network call resolves
    // (Groq can deliver faster than the on-screen typing pace), so re-enabling
    // the composer belongs here, not right after the fetch settles.
    setIsSending(false);
  };

  const enqueueStreamDelta = (deltaText: string) => {
    pendingRevealTextRef.current += deltaText;
  };

  const startRevealTicker = () => {
    stopRevealInterval();
    revealIntervalRef.current = window.setInterval(() => {
      const pending = pendingRevealTextRef.current;

      if (!pending) {
        const doneResult = streamDoneResultRef.current;
        if (doneResult) {
          stopRevealInterval();
          finishStreamedMessage(doneResult.text, doneResult.assistantMessageId);
        }
        return;
      }

      const charsPerTick = pending.length > 1200 ? 14 : pending.length > 600 ? 10 : 6;
      const reveal = pending.slice(0, charsPerTick);
      pendingRevealTextRef.current = pending.slice(charsPerTick);
      revealStreamChars(reveal);
    }, 45);
  };

  const handleSend = async (text?: string) => {
    const nextQuestion = (text ?? question).trim();
    if (!nextQuestion || usage >= MAX_USAGE || isSending) return;

    setMessages((current) => [...current, { role: "user", text: nextQuestion }]);
    setQuestion("");
    setIsSending(true);

    const controller = new AbortController();
    streamAbortControllerRef.current = controller;
    pendingRevealTextRef.current = "";
    streamDoneResultRef.current = null;
    setMessages((current) => [...current, { role: "ai", streaming: true, text: "" }]);
    startRevealTicker();

    try {
      const usingTemporaryPdf = !sessionId;

      if (usingTemporaryPdf && !temporaryPdfText) {
        throw new Error("Prepare a PDF before asking questions.");
      }

      const response = usingTemporaryPdf
        ? await fetch("/api/student/tools/pdf-chat/temporary-messages", {
            body: JSON.stringify({
              context: temporaryPdfText!.slice(0, 16000),
              fileName: pdfFile?.name,
              message: nextQuestion,
              recentMessages: messages.slice(-6),
            }),
            cache: "no-store",
            headers: { "Content-Type": "application/json" },
            method: "POST",
            signal: controller.signal,
          })
        : await fetch("/api/student/tools/pdf-chat/messages", {
            body: JSON.stringify({
              message: nextQuestion,
              sessionId,
            }),
            cache: "no-store",
            headers: { "Content-Type": "application/json" },
            method: "POST",
            signal: controller.signal,
          });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "PDF Chat could not answer right now.");
      }

      const result = await consumeNdjsonTextStream(response, enqueueStreamDelta);
      // The reveal ticker keeps draining pendingRevealTextRef and finalizes
      // the message itself once the queue is empty -- this can be after the
      // network stream has already fully completed, since Groq can deliver
      // faster than the on-screen typing pace.
      streamDoneResultRef.current = {
        assistantMessageId:
          typeof result.assistantMessageId === "string" ? result.assistantMessageId : undefined,
        text: result.text,
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        // User pressed stop; stopReveal() already finalized the message in place.
      } else {
        stopRevealInterval();
        finishStreamedMessage(
          error instanceof Error ? error.message : "PDF Chat could not answer right now.",
        );
      }
    } finally {
      streamAbortControllerRef.current = null;
    }

    setUsage((current) => current + 1);
  };

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
      return;
    }

    setChatStarted(false);
  };

  if (sessionMode && !resourceError && (!sessionId || resourceLoading)) {
    return <StudentPdfChatSessionLoading />;
  }

  if (sessionMode && resourceError) {
    return (
      <div className="fixed inset-x-0 top-0 z-40 flex h-dvh flex-col overflow-hidden bg-[var(--student-shell)] md:left-[96px] lg:left-[264px]">
        <div className="flex min-h-0 flex-1 items-center justify-center px-4">
          <div className="w-full max-w-[420px] rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 text-center shadow-[0_12px_30px_rgba(15,23,42,0.06)] dark:shadow-none">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/20">
              <AlertCircle className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <p className="mt-4 text-[14px] font-black text-[var(--student-text)]">
              Could not open this PDF chat
            </p>
            <p className="mt-2 text-[12.5px] font-medium leading-5 text-[var(--student-text-muted)]">
              {resourceError}
            </p>
            <button
              type="button"
              onClick={handleBack}
              className="mt-4 inline-flex rounded-full border border-[var(--student-border)] px-3.5 py-2 text-[12px] font-bold text-[var(--student-text)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
            >
              Back to chat history
            </button>
          </div>
        </div>
      </div>
    );
  }

  if ((resourceMode || sessionMode) && (!sessionId || resourceLoading || resourceError)) {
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
                  Loading the prepared chat session.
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
                  PDF Chat is not available
                </p>
                <p className="mt-1 text-[12.5px] font-medium leading-5 text-[var(--student-text-muted)]">
                  {resourceError}
                </p>
                <Link
                  href="/student/tools/pdf-chat"
                  className="mt-3 inline-flex rounded-full border border-[var(--student-border)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-text)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
                >
                  Open PDF Chat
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
        backLabel={sessionMode ? "Back to chat history" : undefined}
        question={question}
        messages={messages}
        menuBackLabel={sessionMode ? "Back to chat history" : undefined}
        title={resourceTitle ?? "AI PDF Chat"}
        subtitle={resourceFileName ?? "Ask questions from your uploaded PDF"}
        isSending={isSending}
        usage={usage}
        onQuestionChange={setQuestion}
        onSend={handleSend}
        onBack={handleBack}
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
        processingProgress={temporaryPdfProgress}
        processingStatus={temporaryPdfStatus}
        onDragChange={setIsDragging}
        onFileSelect={handleFile}
        onFileClear={() => {
          preparationRequestRef.current += 1;
          stopPreparationProgress();
          setPdfFile(null);
          setTemporaryPdfText(null);
          setTemporaryPdfError(null);
          setTemporaryPdfStatus("idle");
          setTemporaryPdfProgress(0);
          setIsPreparingTemporaryPdf(false);
        }}
      />
      {temporaryPdfError ? (
        <p className="rounded-[14px] border border-rose-200 bg-rose-50 px-4 py-3 text-center text-[13px] font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
          {temporaryPdfError}
        </p>
      ) : null}
      <StartChatSection
        canStart={canStart && !isPreparingTemporaryPdf}
        label={
          isPreparingTemporaryPdf
            ? "Preparing PDF..."
            : temporaryPdfStatus === "ready"
              ? "Open Prepared Chat"
              : "Select a PDF to start"
        }
        onStart={() => {
          if (!canStart || isPreparingTemporaryPdf) return;
          setChatStarted(true);
        }}
      />
    </>
  );
}
