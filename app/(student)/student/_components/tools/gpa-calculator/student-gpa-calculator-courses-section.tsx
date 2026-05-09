"use client";

import { useMemo } from "react";
import { Calculator, Plus, RefreshCcw, Trash2 } from "lucide-react";

import { StepBadge } from "./student-gpa-calculator-shared-ui";
import type { CourseEntry, GradeScale } from "./student-gpa-calculator-types";

function CourseRow({
  course,
  scaleCap,
  onChange,
  onRemove,
}: {
  course: CourseEntry;
  scaleCap: number;
  onChange: (field: keyof Omit<CourseEntry, "id">, value: string) => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1.95fr)_58px_72px_34px] gap-2 sm:grid-cols-[minmax(0,1.4fr)_88px_minmax(0,1.3fr)_44px] sm:gap-2.5">
      <div className="space-y-1.5">
        <label className="text-[12px] font-medium text-slate-500">Course Code</label>
        <input
          value={course.code}
          onChange={(event) => onChange("code", event.target.value)}
          className="w-full rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-3 py-3 text-[14px] font-medium text-slate-900 outline-none transition focus:border-[var(--student-accent-border)]"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-[12px] font-medium text-slate-500">Unit</label>
        <input
          type="number"
          min={1}
          max={6}
          value={course.unit}
          onChange={(event) => onChange("unit", event.target.value)}
          className="w-full rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-2.5 py-3 text-center text-[14px] font-medium text-slate-900 outline-none transition focus:border-[var(--student-accent-border)] sm:px-3"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-[12px] font-medium text-slate-500">Grade</label>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={scaleCap}
          step="0.01"
          value={course.grade}
          onChange={(event) => onChange("grade", event.target.value)}
          className="w-full rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-2.5 py-3 text-center text-[14px] font-medium text-slate-900 outline-none transition focus:border-[var(--student-accent-border)] sm:px-3"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-[12px] font-medium text-transparent">Delete</label>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${course.code || "course"}`}
          className="flex h-[42px] w-full items-center justify-center rounded-[12px] bg-slate-50 text-rose-500 ring-1 ring-[#e2e8f0] transition hover:bg-rose-50 hover:ring-rose-200 sm:h-[46px] sm:rounded-full"
        >
          <Trash2 className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

function GpaSummaryCard({
  scale,
  gpa,
  totalUnits,
}: {
  scale: GradeScale;
  gpa: number;
  totalUnits: number;
}) {
  const cap = scale === "5.0" ? 5 : 4;
  const performance =
    gpa >= cap * 0.85 ? "Excellent" : gpa >= cap * 0.7 ? "Very Good" : "In Progress";

  return (
    <div className="rounded-[20px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,#312e81_0%,#1d9bf0_100%)] px-5 py-5 text-white shadow-[0_16px_34px_rgba(29,155,240,0.18)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-accent)]/85">
            Your GPA
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="text-[48px] font-semibold leading-none tracking-tight">
              {gpa.toFixed(2)}
            </span>
            <span className="rounded-full bg-emerald-400/15 px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-emerald-200 ring-1 ring-emerald-300/20">
              {performance}
            </span>
          </div>
          <p className="mt-3 text-[15px] text-white/80">Total Units: {totalUnits}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-white/14 px-5 py-3 text-[15px] font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/18"
        >
          <Calculator className="h-4 w-4" strokeWidth={2} />
          Calculate GPA
        </button>

        <button
          type="button"
          aria-label="Reset calculator"
          className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-white/14 text-white ring-1 ring-white/15 transition hover:bg-white/18"
        >
          <RefreshCcw className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

export function CoursesSection({
  scale,
  courses,
  updateCourse,
  addCourse,
  removeCourse,
}: {
  scale: GradeScale;
  courses: CourseEntry[];
  updateCourse: (
    id: string,
    field: keyof Omit<CourseEntry, "id">,
    value: string,
  ) => void;
  addCourse: () => void;
  removeCourse: (id: string) => void;
}) {
  const scaleCap = scale === "5.0" ? 5 : 4;

  const summary = useMemo(() => {
    const totalUnits = courses.reduce((sum, course) => sum + Number(course.unit || 0), 0);
    const totalPoints = courses.reduce(
      (sum, course) =>
        sum + Math.min(Math.max(Number(course.grade) || 0, 0), scaleCap) * Number(course.unit || 0),
      0,
    );

    return {
      totalUnits,
      gpa: totalUnits > 0 ? totalPoints / totalUnits : 0,
    };
  }, [courses, scaleCap]);

  return (
    <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <StepBadge n={2} />
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Add your courses
          </h2>
        </div>
        <button
          type="button"
          onClick={addCourse}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} />
          Add Course
        </button>
      </div>

      <p className="mb-4 text-[12px] leading-5 text-slate-500">
        Enter each course grade as a numeric value. It must be between 0.00 and {scaleCap.toFixed(2)} for the selected scale.
      </p>

      <div className="space-y-4">
        {courses.map((course) => (
          <CourseRow
            key={course.id}
            course={course}
            scaleCap={scaleCap}
            onChange={(field, value) => updateCourse(course.id, field, value)}
            onRemove={() => removeCourse(course.id)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={addCourse}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]/70 px-4 py-3 text-[14px] font-semibold text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
      >
        <Plus className="h-4 w-4" strokeWidth={2.4} />
        Add Another Course
      </button>

      <div className="mt-4">
        <GpaSummaryCard
          scale={scale}
          gpa={summary.gpa}
          totalUnits={summary.totalUnits}
        />
      </div>
    </div>
  );
}
