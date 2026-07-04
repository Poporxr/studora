"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckSquare,
  FileUp,
  Lightbulb,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";

import { QuizHero, StepBadge } from "./student-quiz-generator-hero";
import {
  QUIZ_MAX_CHARS,
  QUIZ_MAX_USAGE,
  QUIZ_MIN_TEXT_CHARS,
  type TimeOption,
} from "./student-quiz-generator-data";
import { useStudentMobileNavVisibility } from "../../use-student-mobile-nav-visibility";
import {
  QuizExitConfirmationSheet,
  QuizResultsView,
  QuizSessionView,
  QuizSettingsSheet,
  QuizSubmitConfirmationSheet,
} from "./student-quiz-generator-views";
import {
  getTemporaryPdfStatusLabel,
  useTemporaryPdfPreparation,
} from "../shared/temporary-pdf-extraction";
import type {
  ContentTab,
  QuizDifficulty,
  QuizSourceMode,
  PreviewQuestion,
  QuizSettings,
} from "./student-quiz-generator-types";

const sourceModes: QuizSourceMode[] = [
  "Auto",
  "From content only",
  "Expand topic with AI",
];
const difficultyModes: QuizDifficulty[] = ["Easy", "Medium", "Hard", "Mixed"];

type GenerateQuizResponse = {
  sessionId: string;
  title: string;
  summary: string;
  questions: PreviewQuestion[];
};

type ResourceQuizContext = {
  document: {
    chunkCount: number;
    id: string;
    processingError: string | null;
    processingStatus: string;
  };
  error?: string;
  resource: {
    fileName: string;
    id: string;
    pageCount: number | null;
    title: string;
    type: string;
  };
  truncated: boolean;
};

type StoredQuizAttempt = {
  sessionId: string;
  questions: PreviewQuestion[];
  selectedAnswers: Record<number, number>;
  currentQuestionIndex: number;
  startedAt: number;
  expiresAt: number | null;
  pausedRemainingMs?: number | null;
  timeLimit: TimeOption;
};

const QUIZ_ATTEMPT_STORAGE_KEY = "studora:quiz-generator:active-attempt";

function getTimeLimitMs(timeLimit: TimeOption) {
  if (timeLimit === "No Limit") return null;

  if (timeLimit === "Custom") {
    return 30 * 60 * 1000;
  }

  const minutes = Number(timeLimit.replace(/\D/g, ""));
  return Number.isFinite(minutes) && minutes > 0 ? minutes * 60 * 1000 : null;
}

function formatCountdown(ms: number | null) {
  if (ms === null) return "No limit";

  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function StudentQuizGeneratorWorkspace({
  initialResourceId,
  onStandaloneChange,
}: {
  initialResourceId?: string | null;
  onStandaloneChange?: (active: boolean) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<ContentTab>("text");
  const [notes, setNotes] = useState("");
  const [usage, setUsage] = useState(3);
  const [showTips, setShowTips] = useState(false);
  const pdfPreparation = useTemporaryPdfPreparation("quiz-generator-upload");
  const pdfFile = pdfPreparation.file;
  const [isDragging, setIsDragging] = useState(false);
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [generatedSessionId, setGeneratedSessionId] = useState<string | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<PreviewQuestion[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [timeLimit, setTimeLimit] = useState<TimeOption>("30 min");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [settings, setSettings] = useState<QuizSettings>({
    count: 10,
    difficulty: "Mixed",
    questionType: "Multiple Choice",
    sourceMode: "Auto",
    includeExplanations: true,
  });
  const [resourceContext, setResourceContext] =
    useState<ResourceQuizContext | null>(null);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [resourceLoading, setResourceLoading] = useState(Boolean(initialResourceId));

  const resourceMode = Boolean(initialResourceId);
  const canGenerate =
    usage < QUIZ_MAX_USAGE &&
    (resourceMode
      ? Boolean(resourceContext) && !resourceLoading
      : tab === "text"
        ? notes.trim().length >= QUIZ_MIN_TEXT_CHARS
        : Boolean(pdfPreparation.text) && !pdfPreparation.isProcessing);
  useStudentMobileNavVisibility(
    showSettingsSheet ||
      showSubmitConfirmation ||
      showExitConfirmation ||
      quizStarted ||
      quizSubmitted,
    onStandaloneChange,
    quizStarted || quizSubmitted,
  );

  const timeLeftMs = expiresAt === null ? null : Math.max(expiresAt - now, 0);
  const timerLabel = formatCountdown(timeLeftMs);
  const quizAttemptStorageKey = initialResourceId
    ? `${QUIZ_ATTEMPT_STORAGE_KEY}:resource:${initialResourceId}`
    : QUIZ_ATTEMPT_STORAGE_KEY;

  useEffect(() => {
    if (!initialResourceId) return;

    let cancelled = false;
    const resourceId = initialResourceId;

    async function loadResourceContext() {
      setResourceLoading(true);
      setResourceError(null);

      try {
        const response = await fetch(
          `/api/student/resources/${encodeURIComponent(
            resourceId,
          )}/ai-context?tool=quiz-generator`,
          { cache: "no-store" },
        );
        const payload = (await response.json().catch(() => null)) as
          | ResourceQuizContext
          | null;

        if (!response.ok || !payload) {
          throw new Error(payload?.error ?? "Could not load this resource.");
        }

        if (!cancelled) {
          setResourceContext(payload);
        }
      } catch (error) {
        if (!cancelled) {
          setResourceError(
            error instanceof Error
              ? error.message
              : "Could not load this resource.",
          );
          setResourceContext(null);
        }
      } finally {
        if (!cancelled) {
          setResourceLoading(false);
        }
      }
    }

    void loadResourceContext();

    return () => {
      cancelled = true;
    };
  }, [initialResourceId]);

  useEffect(() => {
    const storedValue = window.localStorage.getItem(quizAttemptStorageKey);

    if (!storedValue) return;

    let restoreTimer: number | undefined;

    try {
      const stored = JSON.parse(storedValue) as StoredQuizAttempt;

      if (!stored.sessionId || stored.questions.length === 0) return;

      const paused =
        typeof stored.pausedRemainingMs === "number" &&
        stored.pausedRemainingMs >= 0;
      const nextExpiresAt = paused
        ? Date.now() + (stored.pausedRemainingMs ?? 0)
        : stored.expiresAt;
      const expired = nextExpiresAt !== null && nextExpiresAt <= Date.now();

      if (expired) {
        window.localStorage.removeItem(quizAttemptStorageKey);
        return;
      }

      restoreTimer = window.setTimeout(() => {
        setGeneratedSessionId(stored.sessionId);
        setGeneratedQuestions(stored.questions);
        setSelectedAnswers(stored.selectedAnswers ?? {});
        setCurrentQuestionIndex(stored.currentQuestionIndex ?? 0);
        setStartedAt(stored.startedAt);
        setExpiresAt(nextExpiresAt);
        setTimeLimit(stored.timeLimit);

        if (!paused) {
          setQuizStarted(true);
          setQuizSubmitted(false);
        }
      }, 0);
    } catch {
      window.localStorage.removeItem(quizAttemptStorageKey);
    }

    return () => {
      if (restoreTimer !== undefined) {
        window.clearTimeout(restoreTimer);
      }
    };
  }, [quizAttemptStorageKey]);

  useEffect(() => {
    if (!quizStarted) return;

    const interval = window.setInterval(() => setNow(Date.now()), 1000);

    return () => window.clearInterval(interval);
  }, [quizStarted]);

  useEffect(() => {
    if (!quizStarted || !generatedSessionId || !startedAt) return;

    const attempt: StoredQuizAttempt = {
      sessionId: generatedSessionId,
      questions: generatedQuestions,
      selectedAnswers,
      currentQuestionIndex,
      startedAt,
      expiresAt,
      pausedRemainingMs: null,
      timeLimit,
    };

    window.localStorage.setItem(
      quizAttemptStorageKey,
      JSON.stringify(attempt),
    );
  }, [
    currentQuestionIndex,
    expiresAt,
    generatedQuestions,
    generatedSessionId,
    quizStarted,
    selectedAnswers,
    startedAt,
    timeLimit,
    quizAttemptStorageKey,
  ]);

  useEffect(() => {
    if (!quizStarted) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [quizStarted]);

  useEffect(() => {
    if (!quizStarted && !quizSubmitted) return;

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [quizStarted, quizSubmitted]);

  useEffect(() => {
    if (!quizStarted || expiresAt === null || timeLeftMs === null || timeLeftMs > 0) {
      return;
    }

    void submitQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizStarted, expiresAt, timeLeftMs]);

  const handleFile = (file: File) => {
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      setGenerationError(null);
      void pdfPreparation.prepare(file);
      return;
    }

    setGenerationError(
      "Image OCR will be wired in the next batch. Upload a PDF or paste a topic/text for now.",
    );
  };

  const startQuiz = async () => {
    if (!canGenerate || isGenerating) return;

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const extractedText =
        !resourceMode && tab === "pdf"
          ? pdfPreparation.text?.slice(0, QUIZ_MAX_CHARS) ?? null
          : null;
      const response = await fetch("/api/student/tools/quiz-generator/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(resourceMode && initialResourceId
            ? { resourceId: initialResourceId }
            : !resourceMode && tab === "pdf" && pdfPreparation.sessionId
              ? { sessionId: pdfPreparation.sessionId }
              : { input: notes.trim() }),
          settings,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (GenerateQuizResponse & { error?: string })
        | null;

      if (!response.ok || !payload) {
        throw new Error(payload?.error || "Could not generate quiz.");
      }

      if (payload.questions.length === 0) {
        throw new Error("No quiz questions were generated. Try a clearer topic.");
      }

      setGeneratedQuestions(payload.questions);
      setGeneratedSessionId(payload.sessionId);
      const nextStartedAt = Date.now();
      const timeLimitMs = getTimeLimitMs(timeLimit);
      setStartedAt(nextStartedAt);
      setExpiresAt(timeLimitMs === null ? null : nextStartedAt + timeLimitMs);
      setShowSettingsSheet(false);
      setShowSubmitConfirmation(false);
      setQuizStarted(true);
      setQuizSubmitted(false);
      setCurrentQuestionIndex(0);
      setSelectedAnswers({});
      setUsage((current) => Math.min(current + 1, QUIZ_MAX_USAGE));
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : "Could not generate quiz. Try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const leaveQuiz = () => {
    const remainingMs = timeLeftMs;

    if (quizSubmitted) {
      clearCompletedQuiz();
      return;
    }

    if (quizStarted && generatedSessionId && generatedQuestions.length > 0 && startedAt) {
      const pausedAttempt: StoredQuizAttempt = {
        sessionId: generatedSessionId,
        questions: generatedQuestions,
        selectedAnswers,
        currentQuestionIndex,
        startedAt,
        expiresAt,
        pausedRemainingMs: remainingMs,
        timeLimit,
      };

      window.localStorage.setItem(
        quizAttemptStorageKey,
        JSON.stringify(pausedAttempt),
      );
    }

    setQuizStarted(false);
    setQuizSubmitted(false);
    setShowExitConfirmation(false);
    setShowSubmitConfirmation(false);
  };

  const clearCompletedQuiz = () => {
    window.localStorage.removeItem(quizAttemptStorageKey);
    setGeneratedSessionId(null);
    setGeneratedQuestions([]);
    setSelectedAnswers({});
    setCurrentQuestionIndex(0);
    setStartedAt(null);
    setExpiresAt(null);
    setQuizStarted(false);
    setQuizSubmitted(false);
    setShowExitConfirmation(false);
    setShowSubmitConfirmation(false);
  };

  const resumeQuiz = () => {
    if (!generatedSessionId || generatedQuestions.length === 0) return;

    const nextStartedAt = startedAt ?? Date.now();
    const storedValue = window.localStorage.getItem(quizAttemptStorageKey);
    let pausedRemainingMs: number | null | undefined;

    if (storedValue) {
      try {
        const stored = JSON.parse(storedValue) as StoredQuizAttempt;
        pausedRemainingMs = stored.pausedRemainingMs;
      } catch {
        pausedRemainingMs = null;
      }
    }

    setStartedAt(nextStartedAt);
    setExpiresAt(
      typeof pausedRemainingMs === "number" && pausedRemainingMs >= 0
        ? Date.now() + pausedRemainingMs
        : expiresAt,
    );
    setQuizStarted(true);
    setQuizSubmitted(false);
  };

  async function submitQuiz() {
    if (!generatedSessionId || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const answers = Object.fromEntries(
        Object.entries(selectedAnswers)
          .map(([questionIndex, optionIndex]) => {
            const question = generatedQuestions[Number(questionIndex)];

            return question ? [question.id, optionIndex] : null;
          })
          .filter((entry): entry is [string, number] => entry !== null),
      );
      const response = await fetch(
        `/api/student/tools/quiz-generator/sessions/${generatedSessionId}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ answers }),
        },
      );
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Could not submit quiz.");
      }

      window.localStorage.removeItem(quizAttemptStorageKey);
      setGeneratedSessionId(null);
      setStartedAt(null);
      setExpiresAt(null);
      setShowSubmitConfirmation(false);
      setQuizStarted(false);
      setQuizSubmitted(true);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Could not submit quiz. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (quizSubmitted) {
    return (
      <QuizResultsView
        questions={generatedQuestions}
        selectedAnswers={selectedAnswers}
        timeLimit={timeLimit}
        onBack={clearCompletedQuiz}
        onReviewAll={() => setCurrentQuestionIndex(0)}
      />
    );
  }

  if (quizStarted) {
    return (
      <>
        <QuizSessionView
          questions={generatedQuestions}
          currentQuestionIndex={currentQuestionIndex}
          selectedAnswers={selectedAnswers}
          timeLimit={timeLimit}
          timerLabel={timerLabel}
          onSelectAnswer={(questionIndex, optionIndex) => {
            setSelectedAnswers((current) => ({
              ...current,
              [questionIndex]: optionIndex,
            }));
          }}
          onPrevQuestion={() =>
            setCurrentQuestionIndex((current) =>
              current === 0 ? Math.max(generatedQuestions.length - 1, 0) : current - 1,
            )
          }
          onNextQuestion={() =>
            setCurrentQuestionIndex((current) =>
              generatedQuestions.length === 0 ? 0 : (current + 1) % generatedQuestions.length,
            )
          }
          onExit={() => setShowExitConfirmation(true)}
          onSubmitRequest={() => setShowSubmitConfirmation(true)}
        />
        <QuizExitConfirmationSheet
          open={showExitConfirmation}
          onCancel={() => setShowExitConfirmation(false)}
          onConfirm={leaveQuiz}
        />
        <QuizSubmitConfirmationSheet
          open={showSubmitConfirmation}
          answeredCount={Object.keys(selectedAnswers).length}
          totalCount={generatedQuestions.length}
          timeLimit={timeLimit}
          onCancel={() => setShowSubmitConfirmation(false)}
          onConfirm={submitQuiz}
          isSubmitting={isSubmitting}
        />
        {submitError ? (
          <p className="rounded-[14px] border border-rose-200 bg-rose-50 px-4 py-3 text-center text-[13px] font-medium text-rose-700">
            {submitError}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <div className="space-y-4 pb-1 sm:space-y-5">
      <QuizHero usage={usage} maxUsage={QUIZ_MAX_USAGE} />

      <div className="rounded-[18px] border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <StepBadge n={1} />
            <h2 className="text-[15px] font-black tracking-tight text-slate-900 dark:text-white">
              {resourceMode ? "Selected Resource" : "Add Your Content"}
            </h2>
          </div>
          {resourceMode ? (
            <Link
              href="/student/tools/quiz-generator"
              className="text-[13px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)]"
            >
              Remove
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setShowTips((current) => !current)}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
            >
              <Lightbulb className="h-3.5 w-3.5" strokeWidth={2} />
              Tips
            </button>
          )}
        </div>

        {resourceMode ? (
          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-4">
            {resourceLoading ? (
              <div className="flex items-center gap-3">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--student-accent)]" />
                <p className="text-[13px] font-semibold text-[var(--student-text-muted)]">
                  Loading resource...
                </p>
              </div>
            ) : null}

            {!resourceLoading && resourceError ? (
              <div className="rounded-[14px] border border-rose-500/20 bg-rose-500/10 px-3 py-3">
                <p className="text-[13px] font-bold text-rose-500">
                  {resourceError}
                </p>
                <p className="mt-1 text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                  Open the tool normally and paste the content manually for now.
                </p>
              </div>
            ) : null}

            {!resourceLoading && resourceContext ? (
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  <BookOpen className="h-5 w-5" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-[var(--student-text)]">
                    {resourceContext.resource.title}
                  </p>
                  <p className="mt-1 text-[12px] font-semibold text-[var(--student-text-muted)]">
                    {resourceContext.resource.pageCount
                      ? `${resourceContext.resource.pageCount} pages`
                      : "Prepared resource"}{" "}
                    {resourceContext.resource.fileName
                      ? `- ${resourceContext.resource.fileName}`
                      : ""}
                  </p>
                  {resourceContext.truncated ? (
                    <p className="mt-2 text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                      The quiz will use the first prepared section that fits this
                      tool request.
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 border-b border-slate-200/80 dark:border-white/[0.06] sm:grid-cols-2">
          {[
            { id: "text" as const, label: "Topic/Text", icon: Sparkles },
            { id: "pdf" as const, label: "Upload File", icon: FileUp },
          ].map(({ id, label, icon: Icon }) => {
            const active = tab === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center justify-center gap-2 rounded-[14px] px-4 py-3 text-[14px] font-semibold transition ${
                  active
                    ? "text-slate-950 dark:text-white"
                    : "bg-transparent text-slate-400 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
                {label}
              </button>
            );
          })}
            </div>

            {showTips ? (
          <div className="mt-4 rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-4">
            <p className="text-[13px] leading-6 text-[var(--student-accent)]">
              Enter a short topic for a quick quiz, or paste focused notes for
              questions that follow your material more closely.
            </p>
          </div>
            ) : null}

            {tab === "text" ? (
          <div className="mt-4 rounded-[16px] border border-slate-200/80 bg-[#f5f5f5] p-3 sm:p-4 dark:border-white/[0.06] dark:bg-white/[0.04]">
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value.slice(0, QUIZ_MAX_CHARS))}
              rows={8}
              placeholder="Enter a topic like photosynthesis, or paste short study notes here..."
              className="min-h-[190px] w-full resize-none bg-transparent text-[14px] leading-7 text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-300 dark:placeholder:text-slate-600"
            />
            <div className="mt-2 flex justify-end text-[12px] text-slate-500 dark:text-slate-600">
              Min {QUIZ_MIN_TEXT_CHARS} chars - {notes.length.toLocaleString()} /{" "}
              {QUIZ_MAX_CHARS.toLocaleString()} characters
            </div>
          </div>
        ) : (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              const file = event.dataTransfer.files[0];
              if (file) {
                handleFile(file);
              }
            }}
            className={`mt-4 rounded-[20px] border border-dashed p-5 text-center transition ${
              isDragging
                ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                : "border-slate-200/80 bg-[#f5f5f5] dark:border-white/[0.06] dark:bg-white/[0.04]"
            }`}
          >
            {pdfFile ? (
              <div className="flex items-center gap-3 rounded-[12px] border border-slate-200/80 bg-white px-3.5 py-3 text-left dark:border-white/[0.06] dark:bg-[#111]">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  <CheckSquare className="h-5 w-5" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-slate-900 dark:text-white">
                    {pdfFile.name}
                  </p>
                  <p className="text-[12px] text-slate-500 dark:text-slate-600">
                    {(pdfFile.size / 1024 / 1024).toFixed(1)} MB -{" "}
                    {pdfPreparation.status === "idle"
                      ? "PDF selected"
                      : getTemporaryPdfStatusLabel(pdfPreparation.status)}
                  </p>
                </div>
                {pdfPreparation.isProcessing ? (
                  <div
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                    style={{
                      background: `conic-gradient(var(--student-accent) ${pdfPreparation.progress * 3.6}deg, rgba(148,163,184,0.22) 0deg)`,
                    }}
                    aria-label={`PDF preparation ${Math.round(pdfPreparation.progress)} percent`}
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[10px] font-black text-[var(--student-accent)] dark:bg-[#111]">
                      {Math.round(pdfPreparation.progress)}
                    </span>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => pdfPreparation.clear()}
                  disabled={pdfPreparation.isProcessing}
                  aria-label="Remove PDF"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-slate-50 text-slate-500 transition hover:text-rose-500 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-600"
                >
                  <X className="h-4 w-4" strokeWidth={2.3} />
                </button>
              </div>
            ) : (
              <>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  <Upload className="h-6 w-6" strokeWidth={2} />
                </div>
                <p className="text-[15px] font-semibold text-slate-900 dark:text-white">
                  Upload a file to generate quiz questions
                </p>
                <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-600">
                  PDF upload is supported here. Image OCR will come in the next
                  processing batch.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-[13px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                >
                  <Upload className="h-4 w-4" strokeWidth={2} />
                  Choose File
                </button>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) {
                  handleFile(file);
                }
                event.currentTarget.value = "";
              }}
            />
          </div>
            )}
          </>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-[16px] border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
          <div className="mb-2.5 flex items-center gap-2.5">
            <StepBadge n={2} />
            <h2 className="text-[14px] font-black tracking-tight text-slate-900 dark:text-white">
              Source Focus
            </h2>
          </div>
          <div className="grid gap-2">
            {sourceModes.map((mode) => {
              const active = settings.sourceMode === mode;

              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    setSettings((current) => ({
                      ...current,
                      sourceMode: mode,
                    }))
                  }
                  className={`min-h-10 rounded-[11px] border px-3 py-2 text-left text-[12px] font-semibold leading-4 transition ${
                    active
                      ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200/80 bg-[#f5f5f5] text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-500 dark:hover:border-white/[0.12] dark:hover:text-slate-300"
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-[16px] border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
          <div className="mb-2.5 flex items-center gap-2.5">
            <StepBadge n={3} />
            <h2 className="text-[14px] font-black tracking-tight text-slate-900 dark:text-white">
              Difficulty
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {difficultyModes.map((mode) => {
              const active = settings.difficulty === mode;

              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    setSettings((current) => ({
                      ...current,
                      difficulty: mode,
                    }))
                  }
                  className={`h-10 rounded-[11px] border px-3 text-[12px] font-semibold transition ${
                    active
                      ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200/80 bg-[#f5f5f5] text-slate-500 hover:border-slate-300 hover:text-slate-800 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-500 dark:hover:border-white/[0.12] dark:hover:text-slate-300"
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {!quizStarted && !quizSubmitted && generatedSessionId && generatedQuestions.length > 0 ? (
        <section className="rounded-[18px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] p-4 shadow-[0_8px_20px_rgba(15,23,42,0.04)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-[var(--student-text)]">
                Unfinished quiz paused
              </h2>
              <p className="mt-1 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                Continue from question {currentQuestionIndex + 1} with your saved answers.
              </p>
            </div>
            <button
              type="button"
              onClick={resumeQuiz}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent)] px-4 text-[13px] font-bold text-white shadow-[0_10px_20px_rgba(29,155,240,0.2)] transition hover:bg-[var(--student-accent-strong)]"
            >
              Continue Quiz
            </button>
          </div>
        </section>
      ) : null}

      <button
        type="button"
        disabled={!canGenerate || isGenerating}
        onClick={() => {
          if (!canGenerate) return;
          setShowSettingsSheet(true);
        }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-slate-950 px-5 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
      >
        <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
        {isGenerating
          ? "Generating..."
          : !resourceMode && tab === "pdf" && pdfPreparation.isProcessing
            ? "Preparing PDF..."
          : !resourceMode && tab === "pdf"
            ? "Generate Quiz From PDF"
          : resourceMode
            ? "Generate Quiz From Resource"
            : "Generate Quiz"}
      </button>

      {(generationError || (tab === "pdf" ? pdfPreparation.error : null)) ? (
        <p className="rounded-[14px] border border-rose-200 bg-rose-50 px-4 py-3 text-center text-[13px] font-medium text-rose-700">
          {generationError || pdfPreparation.error}
        </p>
      ) : null}

      <p className="flex items-start justify-center gap-2 text-center text-[12px] leading-5 text-slate-500">
        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--student-accent)]" strokeWidth={2} />
        AI will generate and save a quiz based on your topic or content. You can
        choose questions and time before starting.
      </p>

      <QuizSettingsSheet
        open={showSettingsSheet}
        count={settings.count}
        timeLimit={timeLimit}
        onClose={() => setShowSettingsSheet(false)}
        onCountChange={(count) =>
          setSettings((current) => ({
            ...current,
            count,
          }))
        }
        onTimeLimitChange={setTimeLimit}
        onStart={startQuiz}
        isStarting={isGenerating}
      />
      <QuizSubmitConfirmationSheet
        open={showSubmitConfirmation}
        answeredCount={Object.keys(selectedAnswers).length}
        totalCount={generatedQuestions.length}
        timeLimit={timeLimit}
        onCancel={() => setShowSubmitConfirmation(false)}
        onConfirm={submitQuiz}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
