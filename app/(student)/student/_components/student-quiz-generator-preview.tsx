import { Sparkles } from "lucide-react";

import type { PreviewQuestion } from "./student-quiz-generator-types";

export function QuizPreview({
  questions,
  generated,
  currentQuestionIndex,
  selectedAnswers,
  onSelectAnswer,
  onPrevQuestion,
  onNextQuestion,
}: {
  questions: PreviewQuestion[];
  generated: boolean;
  currentQuestionIndex: number;
  selectedAnswers: Record<number, number>;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onPrevQuestion: () => void;
  onNextQuestion: () => void;
}) {
  const question = questions[currentQuestionIndex] ?? questions[0];
  const selectedAnswer = selectedAnswers[currentQuestionIndex];
  const hasAnswered = selectedAnswer !== undefined;

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-50 text-violet-600 ring-1 ring-violet-100">
              <Sparkles className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
                Quiz Preview
              </h3>
              <p className="text-[12px] text-slate-500">
                Try a sample generated question
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1 text-[12px] font-medium text-slate-600">
            Question {questions.length === 0 ? 0 : currentQuestionIndex + 1} of {questions.length}
          </span>
        </div>
      </div>

      <div className="px-4 py-4 sm:px-5 sm:py-5">
        <div className="rounded-[20px] border border-[#e2e8f0] bg-[linear-gradient(180deg,#ffffff_0%,#faf7ff_100%)] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-700 ring-1 ring-violet-100">
                Question
              </span>

              <h4 className="mt-3 text-[17px] font-semibold leading-[1.5] tracking-tight text-slate-950 sm:text-[18px]">
                {question?.question ?? "Generate a quiz to preview your questions here."}
              </h4>
            </div>
          </div>

          <div className="mt-5 space-y-2.5 sm:space-y-3">
            {question?.options.map((option, index) => {
              const isSelected = selectedAnswer === index;
              const isCorrect = hasAnswered && index === question.answerIndex;
              const isWrong = hasAnswered && isSelected && index !== question.answerIndex;

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onSelectAnswer(currentQuestionIndex, index)}
                  className={`flex w-full items-start gap-3 rounded-[16px] border px-3.5 py-3 text-left transition sm:px-4 ${
                    isCorrect
                      ? "border-emerald-200 bg-emerald-50"
                      : isWrong
                        ? "border-rose-200 bg-rose-50"
                        : isSelected
                          ? "border-violet-200 bg-violet-50"
                          : "border-[#e2e8f0] bg-white hover:border-violet-200 hover:bg-violet-50/40"
                  }`}
                >
                  <span
                    className={`mt-[2px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                      isCorrect
                        ? "border-emerald-500 bg-emerald-500 text-white shadow-[0_0_0_3px_rgba(16,185,129,0.12)]"
                        : isWrong
                          ? "border-rose-500 bg-rose-500 text-white shadow-[0_0_0_3px_rgba(244,63,94,0.10)]"
                          : isSelected
                            ? "border-violet-500 bg-violet-500 text-white shadow-[0_0_0_3px_rgba(139,92,246,0.12)]"
                            : "border-slate-300 bg-white text-slate-500"
                    }`}
                  >
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span className="min-w-0 text-[14px] leading-6 text-slate-700 sm:text-[14.5px]">
                    {option}
                  </span>
                </button>
              );
            })}
          </div>

          {generated && hasAnswered ? (
            <div className="mt-5 rounded-[16px] border border-[#e2e8f0] bg-white px-4 py-3.5">
              <p className="text-[13px] leading-6 text-slate-600">
                <span className="font-semibold text-slate-900">Explanation:</span>{" "}
                {question?.explanation}
              </p>
            </div>
          ) : null}

          <div className="mt-5 flex flex-col gap-3 border-t border-[#e2e8f0] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <span
              className={`inline-flex w-fit rounded-full px-3 py-1.5 text-[12px] font-semibold ${
                generated && hasAnswered
                  ? selectedAnswer === question?.answerIndex
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                    : "bg-rose-50 text-rose-700 ring-1 ring-rose-100"
                  : "bg-violet-50 text-violet-700 ring-1 ring-violet-100"
              }`}
            >
              {generated && hasAnswered
                ? selectedAnswer === question?.answerIndex
                  ? "Correct"
                  : "Try Again"
                : "Answer to reveal"}
            </span>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <button
                type="button"
                onClick={onPrevQuestion}
                disabled={questions.length <= 1}
                className="rounded-full border border-[#e2e8f0] bg-white px-3.5 py-2 text-[12px] font-semibold text-slate-600 transition hover:border-violet-200 hover:text-violet-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Prev
              </button>

              <div className="flex items-center gap-1.5 px-1">
                {questions.slice(0, Math.min(questions.length, 6)).map((_, index) => (
                  <span
                    key={index}
                    className={`h-2.5 w-2.5 rounded-full transition ${
                      index === currentQuestionIndex
                        ? "bg-violet-500"
                        : generated
                          ? "bg-slate-300"
                          : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={onNextQuestion}
                disabled={questions.length <= 1}
                className="rounded-full border border-[#e2e8f0] bg-white px-3.5 py-2 text-[12px] font-semibold text-slate-600 transition hover:border-violet-200 hover:text-violet-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
