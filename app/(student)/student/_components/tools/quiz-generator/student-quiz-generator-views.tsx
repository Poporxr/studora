import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  ChevronDown,
  Info,
  Minus,
  Play,
  Plus,
  Share2,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";

import {
  formatTimeLeft,
  QUIZ_TIME_OPTIONS,
  type TimeOption,
} from "./student-quiz-generator-data";
import type {
  PreviewQuestion,
} from "./student-quiz-generator-types";

export function QuizSettingsSheet({
  open,
  count,
  timeLimit,
  onClose,
  onCountChange,
  onTimeLimitChange,
  onStart,
  isStarting,
}: {
  open: boolean;
  count: number;
  timeLimit: TimeOption;
  onClose: () => void;
  onCountChange: (count: number) => void;
  onTimeLimitChange: (timeLimit: TimeOption) => void;
  onStart: () => void;
  isStarting?: boolean;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-[2px] sm:px-5 sm:pb-6">
      <button
        type="button"
        aria-label="Close quiz settings"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <section className="relative w-full overflow-hidden rounded-t-[22px] border border-[#e2e8f0] bg-white text-slate-950 shadow-[0_-24px_70px_rgba(15,23,42,0.22)] sm:max-w-[500px] sm:rounded-[22px]">
        <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-slate-300" />

        <div className="px-4 pb-4 pt-4 sm:px-5">
          <div className="text-center">
            <h2 className="text-[18px] font-bold tracking-tight text-slate-950">
              Quiz Settings
            </h2>
            <p className="mt-1 text-[13px] text-slate-500">
              Confirm the final setup before starting
            </p>
          </div>

          <div className="mt-4 overflow-hidden rounded-[16px] border border-[#e2e8f0] bg-white shadow-[0_8px_20px_rgba(15,23,42,0.05)]">
            <div className="px-3.5 py-3.5">
              <p className="mb-2 text-[13px] font-semibold text-slate-900">
                Number of Questions
              </p>
              <div className="grid grid-cols-[42px_minmax(0,1fr)_42px] overflow-hidden rounded-[11px] border border-[#e2e8f0] bg-slate-50">
                <button
                  type="button"
                  onClick={() => onCountChange(Math.max(5, count - 5))}
                  className="inline-flex h-10 items-center justify-center border-r border-[#e2e8f0] text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
                >
                  <Minus className="h-4 w-4" strokeWidth={2.4} />
                </button>
                <div className="flex h-10 items-center justify-center text-[18px] font-bold text-slate-950">
                  {count}
                </div>
                <button
                  type="button"
                  onClick={() => onCountChange(Math.min(30, count + 5))}
                  className="inline-flex h-10 items-center justify-center border-l border-[#e2e8f0] text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">Min 5 - Max 30</p>
            </div>

            <div className="border-t border-[#e2e8f0] px-3.5 py-3.5">
              <p className="mb-2 text-[13px] font-semibold text-slate-900">
                Time Limit
              </p>
              <div className="grid grid-cols-3 gap-2">
                {QUIZ_TIME_OPTIONS.map((option) => {
                  const active = timeLimit === option;

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => onTimeLimitChange(option)}
                      className={`h-9 rounded-[10px] border text-[12px] font-semibold transition ${
                        active
                          ? "border-[var(--student-accent)] bg-[var(--student-accent)] text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)]"
                          : "border-[#e2e8f0] bg-slate-50 text-slate-600 hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-[13px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-2.5">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--student-accent)]" />
              <p className="text-[12px] leading-5 text-[var(--student-text)]">
                The generated quiz is saved automatically before the attempt starts.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            disabled={isStarting}
            className="mt-3 inline-flex w-full items-center justify-center gap-2.5 rounded-[13px] bg-[var(--student-accent)] px-5 py-3 text-[15px] font-bold text-white shadow-[0_16px_30px_rgba(29,155,240,0.28)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Play className="h-4.5 w-4.5 fill-current" strokeWidth={2} />
            {isStarting ? "Generating Quiz..." : "Start Quiz"}
          </button>
        </div>
      </section>
    </div>
  );
}

export function QuizSessionView({
  questions,
  currentQuestionIndex,
  selectedAnswers,
  timeLimit,
  timerLabel,
  onSelectAnswer,
  onPrevQuestion,
  onNextQuestion,
  onExit,
  onSubmitRequest,
}: {
  questions: PreviewQuestion[];
  currentQuestionIndex: number;
  selectedAnswers: Record<number, number>;
  timeLimit: TimeOption;
  timerLabel?: string;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onPrevQuestion: () => void;
  onNextQuestion: () => void;
  onExit: () => void;
  onSubmitRequest: () => void;
}) {
  const question = questions[currentQuestionIndex] ?? questions[0];
  const selectedAnswer = selectedAnswers[currentQuestionIndex];
  const answeredCount = Object.keys(selectedAnswers).length;
  const isLastQuestion =
    questions.length > 0 && currentQuestionIndex === questions.length - 1;
  const progress =
    questions.length === 0 ? 0 : ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-[calc(100dvh-88px)] pb-32">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onExit}
          aria-label="Back to quiz setup"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onSubmitRequest}
          className="inline-flex h-10 items-center justify-center rounded-full bg-[var(--student-accent)] px-4 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
        >
          Submit
        </button>
      </div>

        <section className="mt-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 shadow-[var(--student-shadow)]">
          <div className="grid grid-cols-[1fr_auto] items-start gap-3 text-[12px] font-medium text-[var(--student-text-muted)] sm:grid-cols-3">
          <span className="font-semibold text-[var(--student-text)]">
            Question {questions.length === 0 ? 0 : currentQuestionIndex + 1} of{" "}
            {questions.length}
          </span>
          <span className="hidden text-center sm:block">{answeredCount} Answered</span>
          <span className="text-right text-[var(--student-accent)]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Timer className="h-4 w-4" strokeWidth={2} />
              {timerLabel ?? formatTimeLeft(timeLimit)}
            </span>
            <span className="mt-0.5 block text-[11px] font-normal text-[var(--student-text-muted)]">
              Time Left
            </span>
          </span>
        </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--student-surface-muted)] ring-1 ring-[var(--student-border)]">
          <div
            className="h-full rounded-full bg-[var(--student-accent)] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        </section>
      </div>

      <main className="pt-5">
        <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
          Multiple Choice
        </span>

        <h1 className="mt-3 text-[20px] font-bold leading-8 tracking-tight text-[var(--student-text)] sm:text-[22px]">
          {question?.question ?? "Generate a quiz to start answering questions."}
        </h1>

        <div className="mt-5 space-y-2.5">
          {question?.options.map((option, index) => {
            const isSelected = selectedAnswer === index;
            const letter = String.fromCharCode(65 + index);

            return (
              <button
                key={`${letter}-${option}`}
                type="button"
                onClick={() => onSelectAnswer(currentQuestionIndex, index)}
                className={`flex min-h-[48px] w-full items-center gap-3 rounded-[12px] border px-3.5 py-2.5 text-left transition ${
                  isSelected
                    ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                    : "border-[var(--student-border)] bg-[var(--student-surface)] hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)]/50"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? "border-[var(--student-accent)] bg-[var(--student-accent)] text-white"
                      : "border-[var(--student-border)] bg-[var(--student-surface-alt)] text-transparent"
                  }`}
                >
                  {isSelected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                </span>
                <span className="text-[13.5px] font-semibold leading-5 text-[var(--student-text)] sm:text-[14px]">
                  {letter}.&nbsp; {option}
                </span>
              </button>
            );
          })}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--student-border)] bg-[var(--student-bg)]/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-[var(--student-bg)]/85 md:left-[96px] md:px-8 lg:left-[264px]">
        <div className="mx-auto grid max-w-[720px] grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onPrevQuestion}
          disabled={questions.length <= 1}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[13px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] font-semibold text-[var(--student-text)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          Previous
        </button>
        <button
          type="button"
          onClick={isLastQuestion ? onSubmitRequest : onNextQuestion}
          disabled={!isLastQuestion && questions.length <= 1}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[13px] bg-[var(--student-accent)] px-4 py-3 text-[14px] font-semibold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLastQuestion ? "Submit" : "Next"}
          {isLastQuestion ? null : (
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          )}
        </button>
      </div>
      </div>
    </div>
  );
}

export function QuizSubmitConfirmationSheet({
  open,
  answeredCount,
  totalCount,
  timeLimit,
  onCancel,
  onConfirm,
  isSubmitting,
}: {
  open: boolean;
  answeredCount: number;
  totalCount: number;
  timeLimit: TimeOption;
  onCancel: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}) {
  if (!open) return null;

  const unansweredCount = Math.max(totalCount - answeredCount, 0);
  const hasTimeRemaining = timeLimit !== "No Limit";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-[2px] sm:px-5 sm:pb-6">
      <button
        type="button"
        aria-label="Close submit confirmation"
        className="absolute inset-0 cursor-default"
        onClick={onCancel}
      />

      <section className="relative w-full overflow-hidden rounded-t-[28px] border border-[#e2e8f0] bg-white shadow-[0_-24px_70px_rgba(15,23,42,0.22)] sm:max-w-[560px] sm:rounded-[28px]">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-300" />

        <div className="px-4 pb-5 pt-5 sm:px-6 sm:pb-6">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
            <CheckSquare className="h-6 w-6" strokeWidth={2} />
          </div>

          <div className="mt-4 text-center">
            <h2 className="text-[20px] font-bold tracking-tight text-slate-950">
              Submit Quiz?
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-slate-500">
              {hasTimeRemaining
                ? `You still have ${formatTimeLeft(timeLimit)} on this quiz.`
                : "You are about to finish this quiz."}{" "}
              Once submitted, your score and explanations will be shown.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-center">
              <p className="text-[22px] font-bold text-slate-950">
                {answeredCount} / {totalCount}
              </p>
              <p className="mt-1 text-[12px] text-slate-500">Answered</p>
            </div>
            <div className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-center">
              <p className="text-[22px] font-bold text-rose-600">
                {unansweredCount}
              </p>
              <p className="mt-1 text-[12px] text-slate-500">Unanswered</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-3.5 text-[14px] font-semibold text-slate-700 transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
            >
              Keep Going
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-[14px] bg-[var(--student-accent)] px-4 py-3.5 text-[14px] font-bold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Submitting..." : "Submit Quiz"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function QuizExitConfirmationSheet({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-[2px] sm:px-5 sm:pb-6">
      <button
        type="button"
        aria-label="Stay in quiz"
        className="absolute inset-0 cursor-default"
        onClick={onCancel}
      />

      <section className="relative w-full overflow-hidden rounded-t-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] shadow-[0_-24px_70px_rgba(15,23,42,0.22)] sm:max-w-[500px] sm:rounded-[24px]">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[var(--student-border)]" />

        <div className="px-4 pb-5 pt-5 sm:px-5">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
            <ArrowLeft className="h-6 w-6" strokeWidth={2} />
          </div>

          <div className="mt-4 text-center">
            <h2 className="text-[20px] font-bold tracking-tight text-[var(--student-text)]">
              Leave Quiz?
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-[var(--student-text-muted)]">
              Leaving this quiz will pause your current attempt. Your generated
              quiz is saved, and you can continue from this device later.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3.5 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
            >
              Stay
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex items-center justify-center rounded-[14px] bg-[var(--student-accent)] px-4 py-3.5 text-[14px] font-bold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)]"
            >
              Leave Quiz
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function QuizResultsView({
  questions,
  selectedAnswers,
  timeLimit,
  onBack,
  onReviewAll,
}: {
  questions: PreviewQuestion[];
  selectedAnswers: Record<number, number>;
  timeLimit: TimeOption;
  onBack: () => void;
  onReviewAll: () => void;
}) {
  const total = questions.length;
  const correct = questions.filter(
    (question, index) => selectedAnswers[index] === question.answerIndex,
  ).length;
  const answered = Object.keys(selectedAnswers).length;
  const incorrect = answered - correct;
  const unanswered = total - answered;
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);

  return (
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to quiz setup"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label="Share results"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <Share2 className="h-4.5 w-4.5" strokeWidth={2} />
        </button>
      </div>

      <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 text-center shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
          <Trophy className="h-8 w-8" strokeWidth={2} />
        </div>
        <h1 className="mt-4 text-[22px] font-bold text-slate-950">
          Quiz Completed!
        </h1>
        <p className="mt-1 text-[14px] text-slate-500">
          Your answers have been submitted.
        </p>

        <div className="mt-5 grid gap-4 rounded-[18px] border border-[#e2e8f0] bg-slate-50 p-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:text-left">
          <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-[10px] border-emerald-500 bg-white text-center shadow-[0_8px_18px_rgba(16,185,129,0.14)]">
            <div>
              <p className="text-[28px] font-bold text-slate-950">{score}%</p>
              <p className="text-[12px] text-slate-500">Score</p>
            </div>
          </div>
          <div className="flex flex-col justify-center divide-y divide-[#e2e8f0]">
            <div className="pb-3">
              <p className="text-[24px] font-bold text-slate-950">
                {correct} / {total}
              </p>
              <p className="text-[13px] text-slate-500">Correct Answers</p>
            </div>
            <div className="pt-3">
              <p className="text-[22px] font-bold text-slate-950">
                {formatTimeLeft(timeLimit)}
              </p>
              <p className="text-[13px] text-slate-500">Time Limit</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-4 rounded-[18px] border border-[#e2e8f0] bg-white p-2 text-center shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        {[
          { label: "Total", value: total, className: "text-slate-950" },
          { label: "Correct", value: correct, className: "text-emerald-600" },
          { label: "Incorrect", value: incorrect, className: "text-rose-600" },
          { label: "Unanswered", value: unanswered, className: "text-slate-950" },
        ].map((item) => (
          <div key={item.label} className="px-2 py-2">
            <p className={`text-[20px] font-bold ${item.className}`}>{item.value}</p>
            <p className="mt-1 text-[11px] text-slate-500">{item.label}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-[16px] font-bold text-slate-950">Question Review</h2>
        {questions.map((question, index) => {
          const selected = selectedAnswers[index];
          const isCorrect = selected === question.answerIndex;
          const isUnanswered = selected === undefined;
          const userAnswer =
            selected === undefined ? "Not answered" : String.fromCharCode(65 + selected);
          const correctAnswer = String.fromCharCode(65 + question.answerIndex);

          return (
            <article
              key={question.id}
              className="rounded-[18px] border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_14px_rgba(15,23,42,0.05)]"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                    isUnanswered
                      ? "bg-slate-400"
                      : isCorrect
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                  }`}
                >
                  {isCorrect ? (
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                  ) : (
                    <XCircle className="h-4 w-4" strokeWidth={2.5} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2">
                    <h3 className="min-w-0 flex-1 text-[14px] font-bold leading-6 text-slate-900">
                      {index + 1}. {question.question}
                    </h3>
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                    <span className="text-slate-500">
                      Your Answer:{" "}
                      <span className={isCorrect ? "text-emerald-600" : "text-rose-600"}>
                        {userAnswer}
                      </span>
                    </span>
                    <span className="text-slate-500">
                      Correct:{" "}
                      <span className="text-emerald-600">{correctAnswer}</span>
                    </span>
                  </div>
                  <p className="mt-3 rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-2.5 text-[13px] leading-6 text-slate-600">
                    {question.explanation}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <button
        type="button"
        onClick={onReviewAll}
        className="inline-flex w-full items-center justify-center rounded-[14px] bg-[var(--student-accent)] px-5 py-3.5 text-[15px] font-bold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)]"
      >
        Review All Answers
      </button>
    </div>
  );
}
