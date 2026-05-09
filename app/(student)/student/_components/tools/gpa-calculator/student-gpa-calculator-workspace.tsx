"use client";

import { useMemo, useState } from "react";
import { Lightbulb } from "lucide-react";

import { CoursesSection } from "./student-gpa-calculator-courses-section";
import { INITIAL_COURSES } from "./student-gpa-calculator-data";
import { GpaHero } from "./student-gpa-calculator-hero";
import { GpaScaleSection } from "./student-gpa-calculator-scale-section";
import type { CourseEntry, GradeScale } from "./student-gpa-calculator-types";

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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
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
