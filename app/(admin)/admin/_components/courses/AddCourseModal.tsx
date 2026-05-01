"use client";

import { useState } from "react";
import {
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ClipboardList,
  Hash,
  Landmark,
  Plus,
  ScrollText,
  UserRound,
  X,
} from "lucide-react";

const faculties = [
  "Faculty of Natural Sciences",
  "Faculty of Physical Sciences",
  "Faculty of Life Sciences",
  "Faculty of Engineering",
  "Faculty of Management Sciences",
  "Faculty of Arts",
] as const;

const departments = [
  "Computer Science",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Civil Engineering",
] as const;

const semesters = ["First Semester", "Second Semester", "Full Year"] as const;
const levels = ["100L", "200L", "300L", "400L", "500L", "Other"] as const;

function RequiredMark() {
  return <span className="ml-1 text-rose-400">*</span>;
}

function FieldShell({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[11.5px] font-semibold text-slate-100">
        {label}
        {required ? <RequiredMark /> : null}
      </label>
      {children}
      {hint ? <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{hint}</p> : null}
    </div>
  );
}

function inputClassName(extra = "") {
  return `h-9 w-full rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 text-[12.5px] text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10 ${extra}`;
}

export function AddCourseModal() {
  const [open, setOpen] = useState(false);
  const [semester, setSemester] = useState<(typeof semesters)[number]>("First Semester");
  const [level, setLevel] = useState<(typeof levels)[number]>("100L");
  const [description, setDescription] = useState("");

  function closeModal() {
    setOpen(false);
    setSemester("First Semester");
    setLevel("100L");
    setDescription("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
      >
        <Plus size={14} />
        Add Course
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/78 px-4 py-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-course-title"
        >
          <button
            type="button"
            aria-label="Close add course modal"
            className="absolute inset-0 cursor-default"
            onClick={closeModal}
          />

          <form
            onSubmit={(event) => {
              event.preventDefault();
              closeModal();
            }}
            className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[820px] flex-col overflow-hidden rounded-[14px] border border-[#3a4b67] bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.14),transparent_24%),linear-gradient(180deg,#111d35_0%,#091123_100%)] shadow-[0_24px_76px_rgba(0,0,0,0.5)]"
          >
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-3.5 pt-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-indigo-400/35 bg-indigo-400/12 text-indigo-300 shadow-[0_0_26px_rgba(99,102,241,0.12)]">
                    <BookOpen className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="add-course-title"
                      className="text-[19px] font-semibold tracking-[-0.04em] text-slate-50"
                    >
                      Create Course
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                      Add a new course to the platform
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-slate-400 transition hover:bg-white/[0.05] hover:text-slate-100"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>

              <div className="mt-3.5 border-t border-[#263650]" />

              <div className="mt-4 grid gap-3.5 lg:grid-cols-2 lg:gap-x-5">
                <FieldShell label="Course Title" required>
                  <div className="relative">
                    <ClipboardList className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="course-title"
                      name="courseTitle"
                      required
                      placeholder="Enter course title"
                      className={inputClassName("pl-10 pr-3")}
                    />
                  </div>
                </FieldShell>

                <FieldShell
                  label="Semester"
                  required
                  hint="Select the semester in which the course will run."
                >
                  <div className="grid grid-cols-3 overflow-hidden rounded-[8px] border border-[#33415f] bg-[#0b1120]/62">
                    {semesters.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setSemester(item)}
                        aria-pressed={semester === item}
                        className={`h-9 border-r border-[#33415f] px-2 text-[11.5px] font-semibold transition last:border-r-0 ${
                          semester === item
                            ? "bg-indigo-500/16 text-slate-50 ring-1 ring-inset ring-indigo-400"
                            : "text-slate-300 hover:bg-white/[0.03] hover:text-slate-100"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <input type="hidden" name="semester" value={semester} />
                </FieldShell>

                <FieldShell
                  label="Course Code"
                  required
                  hint="Use the official code assigned to the course."
                >
                  <div className="relative">
                    <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="course-code"
                      name="courseCode"
                      required
                      placeholder="e.g., CSC 201"
                      className={inputClassName("pl-10 pr-3 uppercase")}
                    />
                  </div>
                </FieldShell>

                <FieldShell
                  label="Course Lecturer"
                  required
                  hint="Assign the primary lecturer for this course."
                >
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="course-lecturer"
                      name="lecturer"
                      required
                      placeholder="Enter lecturer name"
                      className={inputClassName("pl-10 pr-3")}
                    />
                  </div>
                </FieldShell>

                <FieldShell label="Faculty" required>
                  <div className="relative">
                    <Landmark className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      id="course-faculty"
                      name="faculty"
                      required
                      defaultValue=""
                      className={inputClassName("appearance-none pl-10 pr-9 text-slate-300")}
                    >
                      <option value="" disabled>
                        Select faculty
                      </option>
                      {faculties.map((faculty) => (
                        <option key={faculty}>{faculty}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>

                <FieldShell
                  label="Department"
                  required
                  hint="Choose the department responsible for this course."
                >
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      id="course-department"
                      name="department"
                      required
                      defaultValue=""
                      className={inputClassName("appearance-none pl-10 pr-9 text-slate-300")}
                    >
                      <option value="" disabled>
                        Select department
                      </option>
                      {departments.map((department) => (
                        <option key={department}>{department}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>

                <FieldShell label="Status" required hint="Set the current status of the course.">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-emerald-400" />
                    <select
                      id="course-status"
                      name="status"
                      required
                      defaultValue="Active"
                      className={inputClassName("appearance-none pl-10 pr-9")}
                    >
                      <option>Active</option>
                      <option>Review</option>
                      <option>Draft</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>

                <FieldShell
                  label="Level"
                  required
                  hint="Select the academic level for this course."
                >
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {levels.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setLevel(item)}
                        aria-pressed={level === item}
                        className={`inline-flex h-8 items-center justify-center rounded-[8px] border px-2.5 text-[12px] font-semibold transition ${
                          level === item
                            ? "border-cyan-400 bg-cyan-400/10 text-slate-50 shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                            : "border-[#33415f] bg-[#0b1120]/62 text-slate-300 hover:border-cyan-400/35 hover:text-slate-100"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <input type="hidden" name="level" value={level} />
                </FieldShell>

                <div className="lg:col-span-2">
                  <FieldShell
                    label="Description"
                    hint="Summarize the course content, objectives or coverage."
                  >
                    <div className="relative">
                      <ScrollText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <textarea
                        id="course-description"
                        name="description"
                        value={description}
                        onChange={(event) => setDescription(event.target.value.slice(0, 500))}
                        placeholder="Enter a brief course description..."
                        className="min-h-[62px] w-full resize-none rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 py-2.5 pl-10 pr-14 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10"
                      />
                      <span className="absolute bottom-2.5 right-3 text-[11px] text-slate-500">
                        {description.length} / 500
                      </span>
                    </div>
                  </FieldShell>
                </div>
              </div>

              <div className="mt-3.5 border-t border-[#263650]" />
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2.5 px-4 pb-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-10 items-center justify-center rounded-[9px] border border-[#52617a] bg-transparent px-5 text-[12.5px] font-semibold text-slate-100 transition hover:border-cyan-400/35 hover:bg-white/[0.03]"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500"
              >
                <Check className="h-4 w-4" strokeWidth={2.3} />
                Create Course
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
