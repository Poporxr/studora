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

      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-500 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:text-slate-800 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-500 dark:hover:border-white/[0.12] dark:hover:text-slate-300"
        >
          <ArrowLeft className="h-[15px] w-[15px]" strokeWidth={2.2} />
        </button>

        <div className="text-center">
          <h1 className="text-[15px] font-black text-slate-950 dark:text-white">Scan Result</h1>
          <p className="mt-0.5 text-[11.5px] font-medium text-slate-400 dark:text-slate-600">
            {totalCount} questions detected
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-500 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:text-slate-800 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-500 dark:hover:border-white/[0.12] dark:hover:text-slate-300"
        >
          <RotateCcw className="h-[14px] w-[14px]" strokeWidth={2.2} />
        </button>
      </header>

      {/* Source file row */}
      <div className="flex items-center gap-3 rounded-[14px] border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-100 dark:bg-white/[0.06]">
          <FileText className="h-[17px] w-[17px] text-slate-600 dark:text-slate-400" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-slate-900 dark:text-white">{sourceName}</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
              Scan complete
            </span>
            <span className="text-[11.5px] font-medium text-slate-400 dark:text-slate-600">
              {totalCount} questions
            </span>
          </div>
        </div>
      </div>

      {totalCount > 0 ? (
        <>
          {/* Metric cards */}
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

          {/* Filter tabs */}
          <div className="grid grid-cols-3 rounded-[12px] border border-slate-200/80 bg-slate-50 p-1 dark:border-white/[0.06] dark:bg-white/[0.03]">
            {resultTabs.map((tab) => {
              const count =
                tab.id === "all"
                  ? totalCount
                  : tab.id === "objective"
                    ? objectiveCount
                    : theoryCount;
              const active = resultFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onFilterChange(tab.id)}
                  className={`rounded-[8px] px-2 py-2 text-[12.5px] font-bold transition-all duration-150 ${
                    active
                      ? "bg-slate-950 text-white shadow-[0_2px_6px_rgba(15,23,42,0.16)] dark:bg-white dark:text-slate-950"
                      : "text-slate-400 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Question list */}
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
        /* Empty state */
        <div className="rounded-[16px] border border-slate-200/80 bg-white py-14 text-center shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
          <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-[13px] bg-slate-100 dark:bg-white/[0.06]">
            <ClipboardCheck className="h-5 w-5 text-slate-400 dark:text-slate-600" strokeWidth={2} />
          </div>
          <h2 className="text-[15px] font-black text-slate-900 dark:text-white">No questions found</h2>
          <p className="mx-auto mt-1.5 max-w-[22rem] text-[12.5px] leading-6 text-slate-400 dark:text-slate-600">
            No objective or theory questions were found in the {inputSourceLabel}. Try a clearer file or paste the complete question paper.
          </p>
        </div>
      )}
    </div>
  );
}