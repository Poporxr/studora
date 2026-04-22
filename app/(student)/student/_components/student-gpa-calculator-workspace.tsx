"use client";

import { useMemo, useState } from "react";
import {
  Calculator,
  Clock3,
  Lightbulb,
  Plus,
  RefreshCcw,
  Trash2,
} from "lucide-react";

type GradeScale = "5.0" | "4.0";

type CourseEntry = {
  id: string;
  code: string;
  unit: number;
  grade: number;
};

const INITIAL_COURSES: CourseEntry[] = [
  { id: "cmp201", code: "CMP 201", unit: 3, grade: 5.0 },
  { id: "gst101", code: "GST 101", unit: 2, grade: 4.0 },
  { id: "mat201", code: "MAT 201", unit: 3, grade: 4.5 },
  { id: "csc203", code: "CSC 203", unit: 2, grade: 4.5 },
];

function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(79,70,229,0.3)]">
      {n}
    </span>
  );
}

function FreeBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-600 ring-1 ring-emerald-200">
      Free Tool
    </span>
  );
}

function GpaHero() {
  return (
    <div className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)] sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] border border-emerald-100 bg-[linear-gradient(180deg,#ecfdf5_0%,#d1fae5_100%)] shadow-[0_10px_24px_rgba(16,185,129,0.12)] sm:h-[72px] sm:w-[72px] sm:rounded-[20px]">
            <Calculator className="h-7 w-7 text-emerald-600 sm:h-8 sm:w-8" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <FreeBadge />
            <h1 className="mt-2.5 text-[20px] font-semibold leading-tight tracking-tight text-slate-950">
              GPA Calculator
            </h1>
            <p className="mt-1.5 max-w-[28rem] text-[13px] leading-6 text-slate-500 sm:text-[14px]">
              Calculate your GPA instantly and track your academic progress.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GpaScaleSection({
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
          className="text-[13px] font-medium text-indigo-600 transition hover:text-indigo-700"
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
                  ? "border-indigo-500 bg-indigo-50 shadow-[0_8px_18px_rgba(79,70,229,0.10)]"
                  : "border-[#e2e8f0] bg-slate-50 text-slate-700 hover:border-indigo-200"
              }`}
            >
              {active ? (
                <span className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-bl-[12px] rounded-tr-[15px] bg-indigo-600 text-white">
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
          className="w-full rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-3 py-3 text-[14px] font-medium text-slate-900 outline-none transition focus:border-indigo-300"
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
          className="w-full rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-2.5 py-3 text-center text-[14px] font-medium text-slate-900 outline-none transition focus:border-indigo-300 sm:px-3"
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
          className="w-full rounded-[12px] border border-[#e2e8f0] bg-slate-50 px-2.5 py-3 text-center text-[14px] font-medium text-slate-900 outline-none transition focus:border-indigo-300 sm:px-3"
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
    <div className="rounded-[20px] border border-indigo-200 bg-[linear-gradient(180deg,#312e81_0%,#4f46e5_100%)] px-5 py-5 text-white shadow-[0_16px_34px_rgba(79,70,229,0.18)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-indigo-200/85">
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
          <p className="mt-3 text-[15px] text-indigo-100">Total Units: {totalUnits}</p>
        </div>

        <div className="hidden h-20 w-28 shrink-0 rounded-[18px] bg-white/8 sm:block">
          <svg viewBox="0 0 120 80" className="h-full w-full text-indigo-200/90">
            <path
              d="M12 58C23 55 30 44 40 40C50 36 58 48 68 44C81 38 86 22 98 20L108 24V68H12Z"
              fill="currentColor"
              opacity="0.18"
            />
            <path
              d="M12 58C23 55 30 44 40 40C50 36 58 48 68 44C81 38 86 22 98 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="98" cy="20" r="5" fill="currentColor" />
          </svg>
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

function CoursesSection({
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
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-indigo-600 transition hover:text-indigo-700"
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
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-indigo-300 bg-indigo-50/70 px-4 py-3 text-[14px] font-semibold text-indigo-600 transition hover:bg-indigo-50"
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

export function StudentGpaCalculatorWorkspace() {
  const [scale, setScale] = useState<GradeScale>("5.0");
  const [courses, setCourses] = useState<CourseEntry[]>(INITIAL_COURSES);
  const scaleCap = scale === "5.0" ? 5 : 4;

  const updateCourse = (
    id: string,
    field: keyof Omit<CourseEntry, "id">,
    value: string,
  ) => {
    setCourses((current) =>
      current.map((course) =>
        course.id === id
          ? {
              ...course,
              [field]:
                field === "unit"
                  ? Math.max(0, Number(value) || 0)
                  : field === "grade"
                    ? Math.min(Math.max(Number(value) || 0, 0), scaleCap)
                    : value,
            }
          : course,
      ),
    );
  };

  const addCourse = () => {
    setCourses((current) => [
      ...current,
      {
        id: `course-${Date.now()}-${current.length}`,
        code: "",
        unit: 3,
        grade: scaleCap,
      },
    ]);
  };

  const removeCourse = (id: string) => {
    setCourses((current) =>
      current.length > 1 ? current.filter((course) => course.id !== id) : current,
    );
  };

  const normalizedCourses = useMemo(
    () =>
      courses.map((course) => ({
        ...course,
        grade: Math.min(Math.max(Number(course.grade) || 0, 0), scaleCap),
      })),
    [courses, scaleCap],
  );

  return (
    <>
      <GpaHero />
      <GpaScaleSection scale={scale} setScale={setScale} />
      <CoursesSection
        scale={scale}
        courses={normalizedCourses}
        updateCourse={updateCourse}
        addCourse={addCourse}
        removeCourse={removeCourse}
      />
      <div className="rounded-[24px] border border-[#e2e8f0] bg-white px-5 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 ring-1 ring-indigo-200">
            <Lightbulb className="h-5 w-5" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-slate-900">
              Tip: Make sure your grades are correct before calculating.
            </p>
            <p className="mt-1 text-[13px] leading-6 text-slate-500">
              Enter each course grade directly and keep it within the selected scale before recalculating.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
