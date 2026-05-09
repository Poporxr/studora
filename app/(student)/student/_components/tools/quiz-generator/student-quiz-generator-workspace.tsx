"use client";

import { useMemo, useRef, useState } from "react";
import {
  CheckSquare,
  FileUp,
  Lightbulb,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

import { QuizHero, StepBadge } from "./student-quiz-generator-hero";
import {
  buildPreviewQuestions,
  QUIZ_MAX_CHARS,
  QUIZ_MAX_USAGE,
  QUIZ_MIN_TEXT_CHARS,
  type TimeOption,
} from "./student-quiz-generator-data";
import { useStudentMobileNavVisibility } from "../../use-student-mobile-nav-visibility";
import {
  QuizResultsView,
  QuizSessionView,
  QuizSettingsSheet,
  QuizSubmitConfirmationSheet,
} from "./student-quiz-generator-views";
import type {
  ContentTab,
  QuizSettings,
} from "./student-quiz-generator-types";

export function StudentQuizGeneratorWorkspace({
  onStandaloneChange,
}: {
  onStandaloneChange?: (active: boolean) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<ContentTab>("text");
  const [notes, setNotes] = useState("");
  const [usage, setUsage] = useState(3);
  const [showTips, setShowTips] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showSettingsSheet, setShowSettingsSheet] = useState(false);
  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [timeLimit, setTimeLimit] = useState<TimeOption>("30 min");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [settings, setSettings] = useState<QuizSettings>({
    count: 10,
    questionType: "Multiple Choice",
    includeExplanations: true,
  });

  const previewQuestions = useMemo(
    () => buildPreviewQuestions(settings),
    [settings],
  );

  const canGenerate =
    usage < QUIZ_MAX_USAGE &&
    (tab === "text" ? notes.trim().length >= QUIZ_MIN_TEXT_CHARS : Boolean(pdfFile));
  useStudentMobileNavVisibility(
    showSettingsSheet || showSubmitConfirmation || quizStarted || quizSubmitted,
    onStandaloneChange,
    quizStarted || quizSubmitted,
  );

  const handleFile = (file: File) => {
    if (file.type === "application/pdf" || file.type.startsWith("image/")) {
      setPdfFile(file);
    }
  };

  const startQuiz = () => {
    setShowSettingsSheet(false);
    setShowSubmitConfirmation(false);
    setQuizStarted(true);
    setQuizSubmitted(false);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setUsage((current) => Math.min(current + 1, QUIZ_MAX_USAGE));
  };

  const leaveQuiz = () => {
    setQuizStarted(false);
    setQuizSubmitted(false);
    setShowSubmitConfirmation(false);
  };

  const submitQuiz = () => {
    setShowSubmitConfirmation(false);
    setQuizStarted(false);
    setQuizSubmitted(true);
  };

  if (quizSubmitted) {
    return (
      <QuizResultsView
        questions={previewQuestions}
        selectedAnswers={selectedAnswers}
        timeLimit={timeLimit}
        onBack={leaveQuiz}
        onReviewAll={() => setCurrentQuestionIndex(0)}
      />
    );
  }

  if (quizStarted) {
    return (
      <>
        <QuizSessionView
          questions={previewQuestions}
          currentQuestionIndex={currentQuestionIndex}
          selectedAnswers={selectedAnswers}
          timeLimit={timeLimit}
          onSelectAnswer={(questionIndex, optionIndex) => {
            setSelectedAnswers((current) => ({
              ...current,
              [questionIndex]: optionIndex,
            }));
          }}
          onPrevQuestion={() =>
            setCurrentQuestionIndex((current) =>
              current === 0 ? Math.max(previewQuestions.length - 1, 0) : current - 1,
            )
          }
          onNextQuestion={() =>
            setCurrentQuestionIndex((current) =>
              previewQuestions.length === 0 ? 0 : (current + 1) % previewQuestions.length,
            )
          }
          onExit={leaveQuiz}
          onSubmitRequest={() => setShowSubmitConfirmation(true)}
        />
        <QuizSubmitConfirmationSheet
          open={showSubmitConfirmation}
          answeredCount={Object.keys(selectedAnswers).length}
          totalCount={previewQuestions.length}
          timeLimit={timeLimit}
          onCancel={() => setShowSubmitConfirmation(false)}
          onConfirm={submitQuiz}
        />
      </>
    );
  }

  return (
    <div className="space-y-4 pb-1 sm:space-y-5">
      <QuizHero usage={usage} maxUsage={QUIZ_MAX_USAGE} />

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <StepBadge n={1} />
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Add Your Content
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowTips((current) => !current)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
          >
            <Lightbulb className="h-3.5 w-3.5" strokeWidth={2} />
            Tips
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-[18px] bg-slate-100 p-1.5 sm:grid-cols-2">
          {[
            { id: "text" as const, label: "Paste Text", icon: Sparkles },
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
                    ? "bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)]"
                    : "bg-transparent text-slate-600 hover:bg-white hover:text-[var(--student-accent)]"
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
              Paste focused content or upload a PDF with clear headings and key ideas for better quiz questions.
            </p>
          </div>
        ) : null}

        {tab === "text" ? (
          <div className="mt-4 rounded-[20px] border border-[#e2e8f0] bg-slate-50 p-3 sm:p-4">
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value.slice(0, QUIZ_MAX_CHARS))}
              rows={8}
              placeholder="Paste your notes, textbook content, or study material here..."
              className="min-h-[190px] w-full resize-none bg-transparent text-[14px] leading-7 text-slate-800 outline-none placeholder:text-slate-400"
            />
            <div className="mt-2 flex justify-end text-[12px] text-slate-500">
              Min {QUIZ_MIN_TEXT_CHARS} · {notes.length.toLocaleString()} /{" "}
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
                : "border-[#cbd5e1] bg-slate-50"
            }`}
          >
            {pdfFile ? (
              <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3 text-left">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  <CheckSquare className="h-5 w-5" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-slate-900">
                    {pdfFile.name}
                  </p>
                  <p className="text-[12px] text-slate-500">
                    {(pdfFile.size / 1024 / 1024).toFixed(1)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPdfFile(null)}
                  aria-label="Remove PDF"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-slate-50 text-slate-500 transition hover:text-rose-500"
                >
                  <X className="h-4 w-4" strokeWidth={2.3} />
                </button>
              </div>
            ) : (
              <>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  <Upload className="h-6 w-6" strokeWidth={2} />
                </div>
                <p className="text-[15px] font-semibold text-slate-900">
                  Upload a file to generate quiz questions
                </p>
                <p className="mt-2 text-[13px] text-slate-500">
                  PDF, PNG, and JPG files are supported.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--student-accent)] px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
                >
                  <Upload className="h-4 w-4" strokeWidth={2} />
                  Choose File
                </button>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/png,image/jpeg"
              className="hidden"
              onChange={(event) => {
                if (event.target.files?.[0]) {
                  handleFile(event.target.files[0]);
                }
              }}
            />
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={!canGenerate}
        onClick={() => {
          if (!canGenerate) return;
          setShowSettingsSheet(true);
        }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
        Generate Quiz
      </button>

      <p className="flex items-start justify-center gap-2 text-center text-[12px] leading-5 text-slate-500">
        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--student-accent)]" strokeWidth={2} />
        AI will generate a quiz based on your content. You can choose questions
        and time before starting.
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
      />
      <QuizSubmitConfirmationSheet
        open={showSubmitConfirmation}
        answeredCount={Object.keys(selectedAnswers).length}
        totalCount={previewQuestions.length}
        timeLimit={timeLimit}
        onCancel={() => setShowSubmitConfirmation(false)}
        onConfirm={submitQuiz}
      />
    </div>
  );
}
