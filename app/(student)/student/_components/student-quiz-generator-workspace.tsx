"use client";

import { useMemo, useRef, useState } from "react";
import {
  CheckSquare,
  FileUp,
  Lightbulb,
  RefreshCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

import { QuizHero, StepBadge } from "./student-quiz-generator-hero";
import { QuizPreview } from "./student-quiz-generator-preview";
import type {
  ContentTab,
  Difficulty,
  PreviewQuestion,
  QuestionType,
  QuizSettings,
} from "./student-quiz-generator-types";

const MAX_USAGE = 10;
const MAX_CHARS = 50000;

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

export function StudentQuizGeneratorWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<ContentTab>("text");
  const [notes, setNotes] = useState("");
  const [usage, setUsage] = useState(3);
  const [showTips, setShowTips] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [settings, setSettings] = useState<QuizSettings>({
    count: 10,
    difficulty: "Medium",
    questionType: "Multiple Choice",
    includeExplanations: true,
  });

  const previewQuestions = useMemo(
    () => buildPreviewQuestions(settings),
    [settings],
  );

  const canGenerate =
    usage < MAX_USAGE && (tab === "text" ? notes.trim().length > 0 : Boolean(pdfFile));

  const handlePdf = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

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
            { id: "pdf" as const, label: "Upload PDF", icon: FileUp },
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
              {notes.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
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
                handlePdf(file);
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
                  Upload a PDF to generate quiz questions
                </p>
                <p className="mt-2 text-[13px] text-slate-500">
                  Drag and drop here or choose a file from your device.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
                >
                  <Upload className="h-4 w-4" strokeWidth={2} />
                  Choose PDF
                </button>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(event) => {
                if (event.target.files?.[0]) {
                  handlePdf(event.target.files[0]);
                }
              }}
            />
          </div>
        )}
      </div>

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <StepBadge n={2} />
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Customize Quiz
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              setSettings({
                count: 10,
                difficulty: "Medium",
                questionType: "Multiple Choice",
                includeExplanations: true,
              })
            }
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-indigo-600 transition hover:text-indigo-700"
          >
            <RefreshCcw className="h-3.5 w-3.5" strokeWidth={2.1} />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <label className="min-w-0 rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-2.5 sm:p-3.5">
            <span className="mb-2 block text-[11px] font-medium leading-4 text-slate-500 sm:text-[10px]">
              No. of Questions
            </span>
            <select
              value={settings.count}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  count: Number(event.target.value),
                }))
              }
              className="w-full truncate bg-transparent text-[12px] font-semibold text-slate-900 outline-none sm:text-[14px]"
            >
              {[5, 10, 15, 20].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0 rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-2.5 sm:p-3.5">
            <span className="mb-2 block text-[11px] font-medium leading-4 text-slate-500 sm:text-[10px]">
              Difficulty
            </span>
            <select
              value={settings.difficulty}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  difficulty: event.target.value as Difficulty,
                }))
              }
              className="w-full truncate bg-transparent text-[12px] font-semibold text-slate-900 outline-none sm:text-[14px]"
            >
              {["Easy", "Medium", "Hard"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label className="min-w-0 rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-2.5 sm:p-3.5">
            <span className="mb-2 block text-[11px] font-medium leading-4 text-slate-500 sm:text-[10px]">
              Question Types
            </span>
            <select
              value={settings.questionType}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  questionType: event.target.value as QuestionType,
                }))
              }
              className="w-full truncate bg-transparent text-[12px] font-semibold text-slate-900 outline-none sm:text-[14px]"
            >
              {["Multiple Choice", "True / False", "Mixed"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-[18px] border border-[#e2e8f0] bg-slate-50 px-4 py-4">
          <div>
            <p className="text-[14px] font-semibold text-slate-900">Include Explanations</p>
            <p className="mt-1 text-[13px] text-slate-500">
              Show answers with short explanations.
            </p>
          </div>

          <button
            type="button"
            aria-pressed={settings.includeExplanations}
            onClick={() =>
              setSettings((current) => ({
                ...current,
                includeExplanations: !current.includeExplanations,
              }))
            }
            className={`relative inline-flex h-8 w-14 shrink-0 rounded-full transition ${
              settings.includeExplanations ? "bg-indigo-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition ${
                settings.includeExplanations ? "left-7" : "left-1"
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          disabled={!canGenerate}
          onClick={() => {
            if (!canGenerate) return;
            setGenerated(true);
            setCurrentQuestionIndex(0);
            setSelectedAnswers({});
            setUsage((current) => current + 1);
          }}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-indigo-600 px-5 py-3 text-[14px] font-semibold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" strokeWidth={2} />
          Generate Quiz
        </button>
      </div>

      <QuizPreview
        questions={previewQuestions}
        generated={generated}
        currentQuestionIndex={currentQuestionIndex}
        selectedAnswers={selectedAnswers}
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
      />

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-1 ring-emerald-200">
            <Lightbulb className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-slate-900">
              Tip: Be specific with your content for better questions.
            </p>
            <p className="mt-1 text-[13px] leading-6 text-slate-500">
              Cleaner notes and more focused study material produce stronger quiz prompts and better answer choices.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
