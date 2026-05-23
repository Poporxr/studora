"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Building2,
  Check,
  ChevronLeft,
  Hash,
  Layers3,
  Landmark,
  Plus,
  ScrollText,
  X,
} from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { createCourse } from "../academic-record-actions";

export type CourseInstitutionOption = { id: string; label: string };
export type CourseFacultyOption = { id: string; label: string; universityId: string };
export type CourseDepartmentOption = {
  facultyId: string;
  id: string;
  label: string;
  universityId: string;
};
export type CourseLevelOption = { id: string; label: string; universityId: string };

type Step = 1 | 2 | 3;

function inputClassName(extra = "") {
  return `h-9 w-full rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 text-[12.5px] text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10 ${extra}`;
}

function FieldShell({
  children,
  hint,
  label,
  required,
}: {
  children: React.ReactNode;
  hint?: string;
  label: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[11.5px] font-semibold text-slate-100">
        {label}
        {required ? <span className="ml-1 text-rose-400">*</span> : null}
      </label>
      {children}
      {hint ? <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{hint}</p> : null}
    </div>
  );
}

function StepIndicator({ step }: { step: Step }) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {["Scope", "Details", "Review"].map((label, index) => {
        const current = index + 1;
        const active = step === current;
        const done = step > current;

        return (
          <div key={label} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                active || done
                  ? "border-indigo-400/35 bg-indigo-500 text-white"
                  : "border-[#33415f] bg-[#0b1120] text-slate-500"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : current}
            </span>
            <span className={`text-[11px] font-medium ${active ? "text-slate-100" : "text-slate-500"}`}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function RadioCard({
  checked,
  description,
  label,
  onSelect,
}: {
  checked: boolean;
  description?: string;
  label: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-[11px] border px-3 py-2.5 text-left transition ${
        checked
          ? "border-indigo-400/50 bg-indigo-500/12"
          : "border-[#263650] bg-[#0b1120]/58 hover:border-cyan-400/35 hover:bg-[#10172a]"
      }`}
    >
      <span
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
          checked ? "border-indigo-300 bg-indigo-400" : "border-slate-500"
        }`}
      >
        {checked ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-semibold text-slate-100">
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block truncate text-[11px] text-slate-500">
            {description}
          </span>
        ) : null}
      </span>
    </button>
  );
}

export function AddCourseModal({
  departments,
  faculties,
  institutions,
  levels,
}: {
  departments: CourseDepartmentOption[];
  faculties: CourseFacultyOption[];
  institutions: CourseInstitutionOption[];
  levels: CourseLevelOption[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [code, setCode] = useState("");
  const [creditUnits, setCreditUnits] = useState("");
  const [description, setDescription] = useState("");
  const [semester, setSemester] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState("");
  const [selectedUniversityId, setSelectedUniversityId] = useState("");
  const [status, setStatus] = useState("active");
  const [title, setTitle] = useState("");
  const [isPending, startTransition] = useTransition();

  const visibleFaculties = useMemo(
    () => faculties.filter((faculty) => faculty.universityId === selectedUniversityId),
    [faculties, selectedUniversityId],
  );
  const visibleDepartments = useMemo(
    () =>
      departments.filter(
        (department) =>
          department.universityId === selectedUniversityId &&
          (!selectedFacultyId || department.facultyId === selectedFacultyId),
      ),
    [departments, selectedFacultyId, selectedUniversityId],
  );
  const visibleLevels = useMemo(
    () => levels.filter((level) => level.universityId === selectedUniversityId),
    [levels, selectedUniversityId],
  );
  const selectedUniversity = institutions.find(
    (institution) => institution.id === selectedUniversityId,
  );
  const selectedFaculty = faculties.find((faculty) => faculty.id === selectedFacultyId);
  const selectedDepartment = departments.find(
    (department) => department.id === selectedDepartmentId,
  );
  const selectedLevel = levels.find((level) => level.id === selectedLevelId);
  const canContinueScope = Boolean(selectedUniversityId);
  const canContinueDetails = Boolean(code.trim() && title.trim());

  function resetModal() {
    setCode("");
    setCreditUnits("");
    setDescription("");
    setSemester("");
    setSelectedDepartmentId("");
    setSelectedFacultyId("");
    setSelectedLevelId("");
    setSelectedUniversityId("");
    setStatus("active");
    setStep(1);
    setTitle("");
  }

  function closeModal() {
    if (isPending) return;
    setOpen(false);
    resetModal();
  }

  function submitCourse(formData: FormData) {
    startTransition(async () => {
      const result = await createCourse(formData);

      if (result.error) {
        showToast({
          title: "Course not created",
          description: result.error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Course created",
        description: "The course is now available for resources and enrollments.",
        variant: "success",
      });
      setOpen(false);
      resetModal();
      router.refresh();
    });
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
            action={submitCourse}
            className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[900px] flex-col overflow-hidden rounded-[15px] border border-[#425371] bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_24%),linear-gradient(180deg,#13213b_0%,#0a1224_100%)] shadow-[0_28px_90px_rgba(0,0,0,0.5)]"
          >
            <input type="hidden" name="code" value={code} />
            <input type="hidden" name="creditUnits" value={creditUnits} />
            <input type="hidden" name="departmentId" value={selectedDepartmentId} />
            <input type="hidden" name="description" value={description} />
            <input type="hidden" name="facultyId" value={selectedFacultyId} />
            <input type="hidden" name="levelId" value={selectedLevelId} />
            <input type="hidden" name="semester" value={semester} />
            <input type="hidden" name="status" value={status} />
            <input type="hidden" name="title" value={title} />
            <input type="hidden" name="universityId" value={selectedUniversityId} />

            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5">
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
                      Add Course
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                      Scope the university first, then map course ownership with filtered options.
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

              <StepIndicator step={step} />
              <div className="mt-4 border-t border-[#263650]" />

              {step === 1 ? (
                <div className="mt-4 grid gap-4 xl:grid-cols-2">
                  <FieldShell label="University" required hint="Everything else filters from this choice.">
                    <div className="max-h-[250px] space-y-2 overflow-y-auto pr-1">
                      {institutions.map((institution) => (
                        <RadioCard
                          key={institution.id}
                          checked={selectedUniversityId === institution.id}
                          label={institution.label}
                          onSelect={() => {
                            setSelectedUniversityId(institution.id);
                            setSelectedFacultyId("");
                            setSelectedDepartmentId("");
                            setSelectedLevelId("");
                          }}
                        />
                      ))}
                    </div>
                  </FieldShell>

                  <div className="grid gap-4">
                    <FieldShell label="Faculty" hint="Optional course grouping.">
                      <div className="max-h-[160px] space-y-2 overflow-y-auto pr-1">
                        <RadioCard
                          checked={!selectedFacultyId}
                          label="Unassigned faculty"
                          onSelect={() => {
                            setSelectedFacultyId("");
                            setSelectedDepartmentId("");
                          }}
                        />
                        {visibleFaculties.map((faculty) => (
                          <RadioCard
                            key={faculty.id}
                            checked={selectedFacultyId === faculty.id}
                            label={faculty.label}
                            onSelect={() => {
                              setSelectedFacultyId(faculty.id);
                              setSelectedDepartmentId("");
                            }}
                          />
                        ))}
                      </div>
                    </FieldShell>

                    <FieldShell label="Department" hint="Optional owner department.">
                      <div className="max-h-[160px] space-y-2 overflow-y-auto pr-1">
                        <RadioCard
                          checked={!selectedDepartmentId}
                          label="Unassigned department"
                          onSelect={() => setSelectedDepartmentId("")}
                        />
                        {visibleDepartments.map((department) => (
                          <RadioCard
                            key={department.id}
                            checked={selectedDepartmentId === department.id}
                            label={department.label}
                            onSelect={() => setSelectedDepartmentId(department.id)}
                          />
                        ))}
                      </div>
                    </FieldShell>

                    <FieldShell label="Academic Level" hint="Optional level mapping.">
                      <div className="max-h-[130px] space-y-2 overflow-y-auto pr-1">
                        <RadioCard
                          checked={!selectedLevelId}
                          label="Unassigned level"
                          onSelect={() => setSelectedLevelId("")}
                        />
                        {visibleLevels.map((level) => (
                          <RadioCard
                            key={level.id}
                            checked={selectedLevelId === level.id}
                            label={level.label}
                            onSelect={() => setSelectedLevelId(level.id)}
                          />
                        ))}
                      </div>
                    </FieldShell>
                  </div>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:gap-x-6">
                  <FieldShell label="Course Code" required>
                    <div className="relative">
                      <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        required
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                        placeholder="e.g., CSC307"
                        className={inputClassName("pl-10 pr-3 uppercase")}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell label="Course Title" required>
                    <div className="relative">
                      <BookOpen className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        required
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Computer Science Applied Systems"
                        className={inputClassName("pl-10 pr-3")}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell label="Credit Units">
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={creditUnits}
                      onChange={(event) => setCreditUnits(event.target.value)}
                      placeholder="3"
                      className={inputClassName("px-3")}
                    />
                  </FieldShell>

                  <FieldShell label="Semester">
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        ["", "Unassigned"],
                        ["1", "First"],
                        ["2", "Second"],
                      ].map(([value, label]) => (
                        <RadioCard
                          key={label}
                          checked={semester === value}
                          label={label}
                          onSelect={() => setSemester(value)}
                        />
                      ))}
                    </div>
                  </FieldShell>

                  <FieldShell label="Status" required>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ["active", "Active"],
                        ["inactive", "Inactive"],
                      ].map(([value, label]) => (
                        <RadioCard
                          key={value}
                          checked={status === value}
                          label={label}
                          onSelect={() => setStatus(value)}
                        />
                      ))}
                    </div>
                  </FieldShell>

                  <div className="lg:col-span-2">
                    <FieldShell label="Description" hint="Optional summary shown across admin and student views.">
                      <div className="relative">
                        <ScrollText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <textarea
                          value={description}
                          onChange={(event) => setDescription(event.target.value.slice(0, 500))}
                          placeholder="Enter a brief course description..."
                          className="min-h-[78px] w-full resize-none rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 py-2.5 pl-10 pr-14 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10"
                        />
                        <span className="absolute bottom-2.5 right-3 text-[11px] text-slate-500">
                          {description.length} / 500
                        </span>
                      </div>
                    </FieldShell>
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="mt-4 grid gap-3 rounded-[12px] border border-[#263650] bg-[#0b1120]/58 p-3 sm:grid-cols-2">
                  {[
                    ["University", selectedUniversity?.label ?? "Not selected", Landmark],
                    ["Faculty", selectedFaculty?.label ?? "Unassigned", Building2],
                    ["Department", selectedDepartment?.label ?? "Unassigned", Layers3],
                    ["Level", selectedLevel?.label ?? "Unassigned", Layers3],
                    ["Code", code || "Not provided", Hash],
                    ["Title", title || "Not provided", BookOpen],
                  ].map(([label, value, Icon]) => (
                    <div key={String(label)} className="flex items-start gap-3 rounded-[10px] border border-[#1a2238] bg-[#10172a]/70 px-3 py-2.5">
                      <Icon className="mt-0.5 h-4 w-4 text-cyan-300" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500">{String(label)}</p>
                        <p className="truncate text-[13px] font-semibold text-slate-100">
                          {String(value)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#263650] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <button
                type="button"
                onClick={step === 1 ? closeModal : () => setStep((current) => (current - 1) as Step)}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-[#52617a] bg-transparent px-5 text-[12.5px] font-semibold text-slate-100 transition hover:border-cyan-400/35 hover:bg-white/[0.03] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {step === 1 ? "Cancel" : <><ChevronLeft className="h-4 w-4" /> Back</>}
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((current) => (current + 1) as Step)}
                  disabled={
                    isPending ||
                    (step === 1 && !canContinueScope) ||
                    (step === 2 && !canContinueDetails)
                  }
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isPending || !canContinueScope || !canContinueDetails}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check className="h-4 w-4" strokeWidth={2.3} />
                  {isPending ? "Creating..." : "Create Course"}
                </button>
              )}
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
