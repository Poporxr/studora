"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  ChevronDown,
  FileUp,
  Info,
  Lightbulb,
  Minus,
  Play,
  Plus,
  Share2,
  Sparkles,
  Timer,
  Trophy,
  Upload,
  X,
  XCircle,
} from "lucide-react";

import { QuizHero, StepBadge } from "./student-quiz-generator-hero";
import type {
  ContentTab,
  PreviewQuestion,
  QuestionType,
  QuizSettings,
} from "./student-quiz-generator-types";

const MAX_USAGE = 10;
const MAX_CHARS = 50000;
const MIN_TEXT_CHARS = 80;
const TIME_OPTIONS = ["No Limit", "10 min", "20 min", "30 min", "45 min", "Custom"] as const;
type TimeOption = (typeof TIME_OPTIONS)[number];

const QUESTION_BANK: Record<QuestionType, PreviewQuestion[]> = {
  "Multiple Choice": [
    {
      id: "mc-1",
      question: "What is the time complexity of Binary Search?",
      options: ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
      answerIndex: 1,
      explanation:
        "Binary search eliminates half of the remaining elements in each step, so its time complexity is O(log n).",
    },
    {
      id: "mc-2",
      question: "Which data structure follows the LIFO principle?",
      options: ["Queue", "Stack", "Linked List", "Heap"],
      answerIndex: 1,
      explanation:
        "A stack uses the Last In, First Out rule, meaning the most recently added item is removed first.",
    },
    {
      id: "mc-3",
      question: "What is the main purpose of a database index?",
      options: [
        "To store backup copies",
        "To speed up lookups",
        "To reduce table columns",
        "To encrypt records",
      ],
      answerIndex: 1,
      explanation:
        "Indexes improve retrieval speed by helping the database find matching rows without scanning every record.",
    },
    {
      id: "mc-4",
      question: "Which notation describes worst-case performance?",
      options: ["Theta", "Omega", "Big O", "Sigma"],
      answerIndex: 2,
      explanation:
        "Big O notation is commonly used to describe the upper bound or worst-case growth rate of an algorithm.",
    },
    {
      id: "mc-5",
      question: "Which SQL clause is used to filter grouped results?",
      options: ["WHERE", "HAVING", "ORDER BY", "JOIN"],
      answerIndex: 1,
      explanation:
        "HAVING filters results after grouping has already happened, unlike WHERE which filters rows before grouping.",
    },
  ],
  "True / False": [
    {
      id: "tf-1",
      question: "Binary Search works by repeatedly dividing the search interval in half.",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "Binary search eliminates half of the remaining elements at each step, which is why it is efficient on sorted data.",
    },
    {
      id: "tf-2",
      question: "A queue removes the newest item first.",
      options: ["True", "False"],
      answerIndex: 1,
      explanation:
        "A queue follows FIFO, so the oldest inserted item is removed first, not the newest one.",
    },
    {
      id: "tf-3",
      question: "Normalization helps reduce redundancy in databases.",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "Normalization organizes data to reduce duplication and improve consistency across related tables.",
    },
  ],
  Mixed: [
    {
      id: "mix-1",
      question: "Which condition must be true before Binary Search can be applied correctly?",
      options: [
        "The list must contain only numbers",
        "The data must be sorted",
        "The array size must be even",
        "The search key must be unique",
      ],
      answerIndex: 1,
      explanation:
        "Binary search depends on sorted ordering so it can discard half the search space after each comparison.",
    },
    {
      id: "mix-2",
      question: "A stack is commonly used in undo operations.",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "Undo systems usually need the latest action first, which matches the LIFO behavior of a stack.",
    },
    {
      id: "mix-3",
      question: "Which command adds a new row to a SQL table?",
      options: ["UPDATE", "INSERT", "ALTER", "MERGE"],
      answerIndex: 1,
      explanation:
        "INSERT is the SQL command used to create a new record in a table.",
    },
    {
      id: "mix-4",
      question: "The best-case time complexity of linear search is O(1).",
      options: ["True", "False"],
      answerIndex: 0,
      explanation:
        "If the target is found in the first position, linear search completes immediately, which is constant time.",
    },
  ],
};

function buildPreviewQuestions(settings: QuizSettings): PreviewQuestion[] {
  const source =
    settings.questionType === "Mixed"
      ? QUESTION_BANK.Mixed
      : QUESTION_BANK[settings.questionType];

  return Array.from({ length: settings.count }, (_, index) => {
    const base = source[index % source.length];
    return {
      ...base,
      id: `${base.id}-${index}`,
    };
  });
}

function formatTimeLeft(timeLimit: TimeOption) {
  if (timeLimit === "No Limit") return "No limit";
  if (timeLimit === "Custom") return "30:00";

  const minutes = Number(timeLimit.replace(/\D/g, ""));
  return `${String(minutes).padStart(2, "0")}:00`;
}

function QuizSettingsSheet({
  open,
  count,
  timeLimit,
  onClose,
  onCountChange,
  onTimeLimitChange,
  onStart,
}: {
  open: boolean;
  count: number;
  timeLimit: TimeOption;
  onClose: () => void;
  onCountChange: (count: number) => void;
  onTimeLimitChange: (timeLimit: TimeOption) => void;
  onStart: () => void;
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

      <section className="relative w-full overflow-hidden rounded-t-[28px] border border-[#e2e8f0] bg-white text-slate-950 shadow-[0_-24px_70px_rgba(15,23,42,0.22)] sm:max-w-[560px] sm:rounded-[28px]">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-300" />

        <div className="px-4 pb-5 pt-5 sm:px-6 sm:pb-6">
          <div className="text-center">
            <h2 className="text-[20px] font-bold tracking-tight text-slate-950">
              Quiz Settings
            </h2>
            <p className="mt-2 text-[14px] text-slate-500">
              Customize your quiz before starting
            </p>
          </div>

          <div className="mt-6 overflow-hidden rounded-[18px] border border-[#e2e8f0] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
            <div className="px-4 py-4">
              <p className="mb-3 text-[14px] font-semibold text-slate-900">
                Number of Questions
              </p>
              <div className="grid grid-cols-[48px_minmax(0,1fr)_48px] overflow-hidden rounded-[12px] border border-[#e2e8f0] bg-slate-50">
                <button
                  type="button"
                  onClick={() => onCountChange(Math.max(5, count - 5))}
                  className="inline-flex h-11 items-center justify-center border-r border-[#e2e8f0] text-indigo-600 transition hover:bg-indigo-50"
                >
                  <Minus className="h-4 w-4" strokeWidth={2.4} />
                </button>
                <div className="flex h-11 items-center justify-center text-[20px] font-bold text-slate-950">
                  {count}
                </div>
                <button
                  type="button"
                  onClick={() => onCountChange(Math.min(50, count + 5))}
                  className="inline-flex h-11 items-center justify-center border-l border-[#e2e8f0] text-indigo-600 transition hover:bg-indigo-50"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
              <p className="mt-2 text-[12px] text-slate-500">Min 5 - Max 50</p>
            </div>

            <div className="border-t border-[#e2e8f0] px-4 py-4">
              <p className="mb-3 text-[14px] font-semibold text-slate-900">
                Time Limit
              </p>
              <div className="grid grid-cols-3 gap-2">
                {TIME_OPTIONS.map((option) => {
                  const active = timeLimit === option;

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => onTimeLimitChange(option)}
                      className={`h-11 rounded-[12px] border text-[13px] font-semibold transition ${
                        active
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)]"
                          : "border-[#e2e8f0] bg-slate-50 text-slate-600 hover:border-indigo-200 hover:text-indigo-600"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[16px] border border-indigo-100 bg-indigo-50 px-4 py-3.5">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-indigo-600" />
              <p className="text-[13px] leading-6 text-indigo-900">
                The quiz will include multiple choice questions with explanations
                for better understanding.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="mt-4 inline-flex w-full items-center justify-center gap-3 rounded-[14px] bg-indigo-600 px-5 py-3.5 text-[16px] font-bold text-white shadow-[0_16px_30px_rgba(79,70,229,0.28)] transition hover:bg-indigo-700"
          >
            <Play className="h-4.5 w-4.5 fill-current" strokeWidth={2} />
            Start Quiz
          </button>
        </div>
      </section>
    </div>
  );
}

function QuizSessionView({
  questions,
  currentQuestionIndex,
  selectedAnswers,
  timeLimit,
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
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onExit}
          aria-label="Back to quiz setup"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={onSubmitRequest}
          className="inline-flex h-10 items-center justify-center rounded-full bg-indigo-600 px-4 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
        >
          Submit
        </button>
      </div>

      <section className="rounded-[18px] border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <div className="grid grid-cols-3 items-start gap-3 text-[13px] font-medium text-slate-600">
          <span>
            Question {questions.length === 0 ? 0 : currentQuestionIndex + 1} of{" "}
            {questions.length}
          </span>
          <span className="text-center">{answeredCount} Answered</span>
          <span className="text-right text-indigo-600">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Timer className="h-4 w-4" strokeWidth={2} />
              {formatTimeLeft(timeLimit)}
            </span>
            <span className="mt-1 block text-[12px] font-normal text-slate-500">
              Time Left
            </span>
          </span>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/80">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5">
        <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-[12px] font-semibold text-indigo-600 ring-1 ring-indigo-100">
          Multiple Choice
        </span>

        <h1 className="mt-4 text-[20px] font-bold leading-8 tracking-tight text-slate-950">
          {question?.question ?? "Generate a quiz to start answering questions."}
        </h1>

        <div className="mt-6 space-y-3">
          {question?.options.map((option, index) => {
            const isSelected = selectedAnswer === index;
            const letter = String.fromCharCode(65 + index);

            return (
              <button
                key={`${letter}-${option}`}
                type="button"
                onClick={() => onSelectAnswer(currentQuestionIndex, index)}
                className={`flex min-h-[66px] w-full items-center gap-4 rounded-[14px] border px-4 text-left transition ${
                  isSelected
                    ? "border-indigo-300 bg-indigo-50"
                    : "border-[#e2e8f0] bg-slate-50 hover:border-indigo-200 hover:bg-indigo-50/50"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300 bg-white text-transparent"
                  }`}
                >
                  {isSelected ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
                </span>
                <span className="text-[15px] font-semibold text-slate-800">
                  {letter}.&nbsp; {option}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onPrevQuestion}
          disabled={questions.length <= 1}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-3.5 text-[15px] font-semibold text-slate-700 shadow-[0_4px_14px_rgba(15,23,42,0.04)] transition hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
          Previous
        </button>
        <button
          type="button"
          onClick={isLastQuestion ? onSubmitRequest : onNextQuestion}
          disabled={!isLastQuestion && questions.length <= 1}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] bg-indigo-600 px-4 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLastQuestion ? "Submit" : "Next"}
          {isLastQuestion ? null : (
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          )}
        </button>
      </div>
    </div>
  );
}

function QuizSubmitConfirmationSheet({
  open,
  answeredCount,
  totalCount,
  timeLimit,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  answeredCount: number;
  totalCount: number;
  timeLimit: TimeOption;
  onCancel: () => void;
  onConfirm: () => void;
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
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-[18px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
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
              className="inline-flex items-center justify-center rounded-[14px] border border-[#e2e8f0] bg-white px-4 py-3.5 text-[14px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-600"
            >
              Keep Going
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex items-center justify-center rounded-[14px] bg-indigo-600 px-4 py-3.5 text-[14px] font-bold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700"
            >
              Submit Quiz
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function QuizResultsView({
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label="Share results"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-600"
          >
            <Share2 className="h-4.5 w-4.5" strokeWidth={2} />
          </button>
        </div>

        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 text-center shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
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
                    <p className="mt-3 rounded-[14px] border border-indigo-100 bg-indigo-50 px-3 py-2.5 text-[13px] leading-6 text-slate-600">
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
          className="inline-flex w-full items-center justify-center rounded-[14px] bg-indigo-600 px-5 py-3.5 text-[15px] font-bold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700"
        >
          Review All Answers
        </button>
    </div>
  );
}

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
    usage < MAX_USAGE &&
    (tab === "text" ? notes.trim().length >= MIN_TEXT_CHARS : Boolean(pdfFile));

  useEffect(() => {
    const hidden =
      showSettingsSheet || showSubmitConfirmation || quizStarted || quizSubmitted;
    onStandaloneChange?.(quizStarted || quizSubmitted);

    window.dispatchEvent(
      new CustomEvent("student-mobile-nav-visibility", {
        detail: { hidden },
      }),
    );

    return () => {
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", {
          detail: { hidden: false },
        }),
      );
      onStandaloneChange?.(false);
    };
  }, [
    onStandaloneChange,
    showSettingsSheet,
    showSubmitConfirmation,
    quizStarted,
    quizSubmitted,
  ]);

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
    setUsage((current) => Math.min(current + 1, MAX_USAGE));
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
      <QuizHero usage={usage} maxUsage={MAX_USAGE} />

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
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-indigo-600 transition hover:text-indigo-700"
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
                    ? "bg-indigo-600 text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                    : "bg-transparent text-slate-600 hover:bg-white hover:text-indigo-600"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
                {label}
              </button>
            );
          })}
        </div>

        {showTips ? (
          <div className="mt-4 rounded-[14px] border border-indigo-100 bg-indigo-50 p-4">
            <p className="text-[13px] leading-6 text-indigo-700">
              Paste focused content or upload a PDF with clear headings and key ideas for better quiz questions.
            </p>
          </div>
        ) : null}

        {tab === "text" ? (
          <div className="mt-4 rounded-[20px] border border-[#e2e8f0] bg-slate-50 p-3 sm:p-4">
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value.slice(0, MAX_CHARS))}
              rows={8}
              placeholder="Paste your notes, textbook content, or study material here..."
              className="min-h-[190px] w-full resize-none bg-transparent text-[14px] leading-7 text-slate-800 outline-none placeholder:text-slate-400"
            />
            <div className="mt-2 flex justify-end text-[12px] text-slate-500">
              Min {MIN_TEXT_CHARS} · {notes.length.toLocaleString()} /{" "}
              {MAX_CHARS.toLocaleString()} characters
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
                ? "border-indigo-400 bg-indigo-50"
                : "border-[#cbd5e1] bg-slate-50"
            }`}
          >
            {pdfFile ? (
              <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3 text-left">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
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
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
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
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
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
        className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-indigo-600 px-5 py-3.5 text-[15px] font-semibold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
        Generate Quiz
      </button>

      <p className="flex items-start justify-center gap-2 text-center text-[12px] leading-5 text-slate-500">
        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" strokeWidth={2} />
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
