"use client";

import { ArrowLeft, ClipboardCheck, FileText, RotateCcw } from "lucide-react";

import type {
  DetectedPastQuestion,
  PastQuestionsFilter,
} from "./student-past-questions-solver-data";
import { StudentPastQuestionsSolverQuestionCard } from "./student-past-questions-solver-question-card";
import { StudentPastQuestionsSolverScanMetricCard } from "./student-past-questions-solver-scan-metric-card";

const resultTabs: Array<{ id: PastQuestionsFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "objective", label: "Objective" },
  { id: "theory", label: "Theory" },
];

export function StudentPastQuestionsSolverResultsView({
  sourceName,
  totalCount,
  objectiveCount,
  theoryCount,
  resultFilter,
  filteredQuestions,
  inputSourceLabel,
  onBack,
  onReset,
  onFilterChange,
  onQuestionOpen,
}: {
  sourceName: string;
  totalCount: number;
  objectiveCount: number;
  theoryCount: number;
  resultFilter: PastQuestionsFilter;
  filteredQuestions: DetectedPastQuestion[];
  inputSourceLabel: string;
  onBack: () => void;
  onReset: () => void;
  onFilterChange: (filter: PastQuestionsFilter) => void;
  onQuestionOpen: (question: DetectedPastQuestion) => void;
}) {
  return (
    <div className="space-y-4 pb-4">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="text-center">
          <h1 className="text-[17px] font-bold text-slate-950">Scan Result</h1>
          <p className="mt-0.5 text-[12px] text-slate-400">
            {totalCount} questions detected
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={2} />
        </button>
      </header>

      <div className="flex items-center gap-3.5 rounded-[18px] border border-[#e2e8f0] bg-white px-4 py-4 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]">
          <FileText className="h-5 w-5 text-[var(--student-accent)]" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-slate-900">
            {sourceName}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
              Scan complete
            </span>
            <span className="text-[12px] text-slate-400">
              {totalCount} questions
            </span>
          </div>
        </div>
      </div>

      {totalCount > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <StudentPastQuestionsSolverScanMetricCard
              label="Objective"
              value={objectiveCount}
              icon={ClipboardCheck}
            />
            <StudentPastQuestionsSolverScanMetricCard
              label="Theory"
              value={theoryCount}
              icon={FileText}
            />
          </div>

          <div className="grid grid-cols-3 rounded-[12px] border border-[#e2e8f0] bg-slate-50 p-1">
            {resultTabs.map((tab) => {
              const count =
                tab.id === "all"
                  ? totalCount
                  : tab.id === "objective"
                    ? objectiveCount
                    : theoryCount;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFilterChange(tab.id)}
                  className={`rounded-[8px] px-2 py-2 text-[13px] font-semibold transition ${
                    resultFilter === tab.id
                      ? "bg-[var(--student-accent)] text-white shadow-[0_2px_8px_rgba(29,155,240,0.2)]"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {filteredQuestions.map((question) => (
              <StudentPastQuestionsSolverQuestionCard
                key={question.id}
                question={question}
                onOpen={() => onQuestionOpen(question)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="rounded-[20px] border border-[#e2e8f0] bg-white py-14 text-center shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#e2e8f0] bg-slate-50">
            <ClipboardCheck className="h-5 w-5 text-slate-400" strokeWidth={2} />
          </div>
          <h2 className="text-[16px] font-semibold text-slate-900">
            No questions found
          </h2>
          <p className="mx-auto mt-2 max-w-[22rem] text-[13px] leading-6 text-slate-500">
            No objective or theory questions were found in the {inputSourceLabel}.
            Try a clearer file or paste the complete question paper.
          </p>
        </div>
      )}
    </div>
  );
}
