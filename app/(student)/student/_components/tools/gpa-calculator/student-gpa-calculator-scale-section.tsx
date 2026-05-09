"use client";

import { StepBadge } from "./student-gpa-calculator-shared-ui";
import type { GradeScale } from "./student-gpa-calculator-types";

export function GpaScaleSection({
  scale,
  setScale,
}: {
  scale: GradeScale;
  setScale: (scale: GradeScale) => void;
}) {
  const options = [
    { scale: "5.0" as const, label: "5.0 Scale", range: "0.00 - 5.00" },
    { scale: "4.0" as const, label: "4.0 Scale", range: "0.00 - 4.00" },
  ];

  return (
    <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <StepBadge n={1} />
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Select grading system
          </h2>
        </div>
        <button
          type="button"
          className="text-[13px] font-medium text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
        >
          What&apos;s this?
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const active = option.scale === scale;

          return (
            <button
              key={option.scale}
              type="button"
              onClick={() => setScale(option.scale)}
              className={`relative rounded-[16px] border px-4 py-5 text-center transition ${
                active
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] shadow-[0_8px_18px_rgba(29,155,240,0.10)]"
                  : "border-[#e2e8f0] bg-slate-50 text-slate-700 hover:border-[var(--student-accent-border)]"
              }`}
            >
              {active ? (
                <span className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-bl-[12px] rounded-tr-[15px] bg-[var(--student-accent)] text-white">
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.415 0l-3-3a1 1 0 111.414-1.42l2.293 2.294 6.543-6.544a1 1 0 011.415 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              ) : null}

              <p className="text-[16px] font-semibold text-slate-900">{option.label}</p>
              <p className="mt-1.5 text-[13px] text-slate-500">{option.range}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
