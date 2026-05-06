"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Search } from "lucide-react";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

type Step = 1 | 2 | 3 | "complete";
type OnboardingDepartment = {
  id: string;
  name: string;
};
type OnboardingFaculty = {
  id: string;
  name: string;
  departments: OnboardingDepartment[];
};
type OnboardingLevel = {
  id: string;
  name: string;
  rank: number;
};
type OnboardingSemester = {
  label: string;
  value: number;
};
export type StudentOnboardingData = {
  currentTerm: {
    id: string;
    name: string;
    semester: number;
  } | null;
  faculties: OnboardingFaculty[];
  levels: OnboardingLevel[];
  semesters: OnboardingSemester[];
};
type InitialSelection = {
  departmentId: string;
  facultyId: string;
  levelId: string;
  semester: number;
};

function matchesSearch(value: string, query: string) {
  return value.toLowerCase().includes(query.trim().toLowerCase());
}

function StepDots({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex items-center gap-2">
      {[1, 2, 3].map((item) => (
        <span
          key={item}
          className={`h-2.5 w-2.5 rounded-full transition ${
            item <= step ? "bg-indigo-600" : "bg-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

function OnboardingLogo() {
  return (
    <Link href="/student" aria-label="Studora home" className="inline-flex w-fit">
      <StudoraLogo
        compact
        className="h-9 w-auto text-[var(--student-text)] sm:h-10"
      />
    </Link>
  );
}

function DesktopBrand() {
  return (
    <Link href="/student" aria-label="Studora home" className="inline-flex w-fit">
      <StudoraLogo
        compact
        className="h-9 w-auto text-[var(--student-text)] sm:h-10"
      />
    </Link>
  );
}

function DesktopSidePanel({ step }: { step: 1 | 2 | 3 }) {
  const content = {
    1: {
      eyebrow: "Academic profile",
      title: "Select your faculty",
      subtitle: "We'll use this to personalize your resources and updates.",
    },
    2: {
      eyebrow: "Academic profile",
      title: "Select your department",
      subtitle: "Choose the department you're currently studying in.",
    },
    3: {
      eyebrow: "Final step",
      title: "Select level and semester",
      subtitle: "Choose your current academic level and semester.",
    },
  }[step];

  return (
    <aside className="relative hidden overflow-hidden bg-indigo-50/55 px-8 py-10 md:flex md:flex-col md:justify-between lg:px-10 lg:py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgba(99,102,241,0.10),transparent_24%),radial-gradient(circle_at_85%_75%,rgba(124,58,237,0.08),transparent_28%)]" />
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full border border-white/70" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-64 w-64 rounded-full border border-white/80" />

      <div className="relative">
        <p className="text-[13px] font-semibold text-indigo-600">
          {content.eyebrow}
        </p>
        <h2 className="mt-5 max-w-[290px] text-[24px] font-bold leading-[1.12] tracking-[-0.045em] text-slate-950 lg:text-[27px]">
          {content.title}
        </h2>
        <p className="mt-4 max-w-[280px] text-[14px] leading-6 text-slate-500">
          {content.subtitle}
        </p>
      </div>

      <div className="relative">
        <div className="h-px w-full bg-slate-200/80" />
        <div className="mt-8 space-y-4">
          {[
            "Personalized resources",
            "Smart recommendations",
            "Relevant academic updates",
          ].map((item) => (
            <div key={item} className="flex items-center gap-3 text-[12px] font-semibold text-slate-600">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                <Check className="h-3 w-3" strokeWidth={2.8} />
              </span>
              {item}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 text-slate-500 shadow-[0_8px_24px_rgba(15,23,42,0.04)] focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-100">
      <Search className="h-4 w-4 shrink-0" strokeWidth={2} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full border-none bg-transparent text-[14px] text-slate-900 outline-none placeholder:text-slate-400"
      />
    </label>
  );
}

function SelectRow({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-12 w-full items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-left text-[14px] font-medium transition ${
        selected
          ? "border-indigo-500 bg-indigo-50/80 text-slate-950 shadow-[0_10px_24px_rgba(79,70,229,0.08)]"
          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/30"
      }`}
    >
      <span className="truncate">{label}</span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
          selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300"
        }`}
      >
        {selected ? <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> : null}
      </span>
    </button>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-[13px] font-medium leading-5 text-slate-500">
      {message}
    </div>
  );
}

function PrimaryButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 px-5 text-[14px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.2)] transition hover:from-indigo-500 hover:to-indigo-700 disabled:cursor-not-allowed disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none"
    >
      {children}
    </button>
  );
}

function SecondaryButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-12 flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-[14px] font-semibold text-slate-800 shadow-[0_8px_22px_rgba(15,23,42,0.04)] transition hover:border-indigo-200 hover:bg-indigo-50/40"
    >
      {children}
    </button>
  );
}

export function StudentOnboardingClient({
  data,
  initialSelection,
}: {
  data: StudentOnboardingData;
  initialSelection: InitialSelection;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [selectedFacultyId, setSelectedFacultyId] = useState(
    initialSelection.facultyId,
  );
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(
    initialSelection.departmentId,
  );
  const [selectedLevelId, setSelectedLevelId] = useState(initialSelection.levelId);
  const [selectedSemester, setSelectedSemester] = useState(
    initialSelection.semester,
  );
  const [facultySearch, setFacultySearch] = useState("");
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const filteredFaculties = useMemo(
    () =>
      data.faculties.filter((faculty) =>
        matchesSearch(faculty.name, facultySearch),
      ),
    [data.faculties, facultySearch],
  );

  const selectedFacultyData = data.faculties.find(
    (faculty) => faculty.id === selectedFacultyId,
  );
  const selectedDepartmentData = selectedFacultyData?.departments.find(
    (department) => department.id === selectedDepartmentId,
  );
  const selectedLevelData = data.levels.find(
    (level) => level.id === selectedLevelId,
  );
  const selectedSemesterData = data.semesters.find(
    (semester) => semester.value === selectedSemester,
  );

  const filteredDepartments = useMemo(() => {
    return (selectedFacultyData?.departments ?? []).filter((department) =>
      matchesSearch(department.name, departmentSearch),
    );
  }, [departmentSearch, selectedFacultyData]);
  const canContinueToDepartments = Boolean(selectedFacultyData);
  const canContinueToAcademicDetails = Boolean(selectedDepartmentData);
  const canFinishSetup = Boolean(
    selectedFacultyData &&
      selectedDepartmentData &&
      selectedLevelData &&
      selectedSemesterData,
  );

  function handleFacultySelect(facultyId: string) {
    setSelectedFacultyId(facultyId);
    setSelectedDepartmentId("");
    setDepartmentSearch("");
  }

  async function finishSetup() {
    if (!canFinishSetup) {
      setSaveError("Please complete all onboarding selections.");
      return;
    }

    const values = {
      facultyId: selectedFacultyData?.id,
      departmentId: selectedDepartmentData?.id,
      levelId: selectedLevelData?.id,
      semester: selectedSemesterData?.value,
    };

    setIsSaving(true);
    setSaveError("");

    try {
      const response = await fetch("/api/auth/complete-onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        redirectTo?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "We couldn't save your onboarding details. Please try again.");
      }

      setStep("complete");
      router.replace(payload?.redirectTo ?? "/student/dashboard");
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "We couldn't save your onboarding details. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (step === "complete") {
    return (
      <main className="min-h-dvh bg-[linear-gradient(180deg,#ffffff_0%,#f8f7ff_100%)] px-4 py-6 text-slate-950">
        <div className="mx-auto w-full max-w-[520px] md:hidden">
          <OnboardingLogo />
        </div>
        <section className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[520px] flex-col justify-center md:hidden">
          <div className="rounded-[28px] border border-slate-200 bg-white px-5 py-7 text-center shadow-[0_24px_70px_rgba(79,70,229,0.10)] sm:px-8">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Check className="h-10 w-10" strokeWidth={2.7} />
            </div>

            <h1 className="mt-6 text-[30px] font-bold tracking-[-0.04em] text-slate-950">
              You&apos;re all set
            </h1>
            <p className="mx-auto mt-3 max-w-[300px] text-[15px] leading-6 text-slate-500">
              Your dashboard is ready based on your academic profile.
            </p>

            <div className="mt-7 rounded-3xl border border-slate-200 bg-white px-4 text-left">
              {[
                ["Faculty", selectedFacultyData?.name ?? ""],
                ["Department", selectedDepartmentData?.name ?? ""],
                ["Level", selectedLevelData?.name ?? ""],
                ["Semester", selectedSemesterData?.label ?? ""],
              ].map(([label, value], index) => (
                <div
                  key={label}
                  className={`flex items-center justify-between gap-4 py-4 text-[14px] ${
                    index === 3 ? "" : "border-b border-slate-100"
                  }`}
                >
                  <span className="text-slate-500">{label}</span>
                  <span className="truncate font-semibold text-indigo-600">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href="/student/dashboard"
              className="mt-7 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 px-5 text-[14px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.2)]"
            >
              Go to dashboard
            </Link>

            <p className="mx-auto mt-4 max-w-[260px] text-[13px] leading-5 text-slate-400">
              You can update this information anytime in your settings.
            </p>
          </div>
        </section>

        <section className="hidden min-h-dvh flex-col md:flex">
          <header className="flex h-16 shrink-0 items-center border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 sm:px-5 lg:px-8">
            <DesktopBrand />
          </header>

          <div className="flex flex-1 items-center justify-center px-6 py-8">
            <div className="w-full max-w-[720px] rounded-[26px] border border-slate-200 bg-white px-14 py-12 text-center shadow-[0_24px_80px_rgba(79,70,229,0.10)]">
              <div className="flex items-center justify-center gap-3">
                <span className="text-[13px] font-semibold text-indigo-600">
                  Complete
                </span>
                <StepDots step={3} />
              </div>

              <div className="mx-auto mt-14 flex h-24 w-24 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Check className="h-12 w-12" strokeWidth={2.7} />
              </div>

              <h1 className="mt-7 text-[40px] font-bold tracking-[-0.05em] text-slate-950">
                You&apos;re all set
              </h1>
              <p className="mx-auto mt-3 max-w-[360px] text-[17px] leading-7 text-slate-500">
                Your dashboard is ready based on your academic profile.
              </p>

              <div className="mx-auto mt-8 max-w-[520px] rounded-3xl border border-slate-200 bg-white px-7 text-left">
                {[
                  ["Faculty", selectedFacultyData?.name ?? ""],
                  ["Department", selectedDepartmentData?.name ?? ""],
                  ["Level", selectedLevelData?.name ?? ""],
                  ["Semester", selectedSemesterData?.label ?? ""],
                ].map(([label, value], index) => (
                  <div
                    key={label}
                    className={`flex items-center justify-between gap-6 py-5 text-[16px] ${
                      index === 3 ? "" : "border-b border-slate-100"
                    }`}
                  >
                    <span className="text-slate-500">{label}</span>
                    <span className="truncate font-semibold text-indigo-600">
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                href="/student/dashboard"
                className="mx-auto mt-8 inline-flex h-12 w-full max-w-[520px] items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 px-5 text-[15px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.2)]"
              >
                Go to dashboard
              </Link>

              <p className="mx-auto mt-4 max-w-[320px] text-[14px] leading-6 text-slate-400">
                You can update this information anytime in your settings.
              </p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-white text-slate-950">
      <section className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] pt-8 sm:px-6 md:hidden">
        <OnboardingLogo />

        <div className="mt-8 flex items-center justify-between">
          <span className="text-[13px] font-semibold text-indigo-600">
            Step {step} of 3
          </span>
          <StepDots step={step} />
        </div>

        {step === 1 ? (
          <>
            <div className="mt-10">
              <h1 className="text-[30px] font-bold leading-tight tracking-[-0.045em] text-slate-950">
                Select your faculty
              </h1>
              <p className="mt-3 max-w-[300px] text-[15px] leading-6 text-slate-500">
                We&apos;ll use this to personalize your resources and updates.
              </p>
            </div>

            <div className="mt-7">
              <SearchField
                value={facultySearch}
                onChange={setFacultySearch}
                placeholder="Search faculty"
              />
            </div>

            <div className="mt-6 flex-1 space-y-3">
              {filteredFaculties.length === 0 ? (
                <EmptyState message="No matching faculties are available." />
              ) : null}
              {filteredFaculties.map((faculty) => (
                <SelectRow
                  key={faculty.id}
                  label={faculty.name}
                  selected={selectedFacultyId === faculty.id}
                  onClick={() => handleFacultySelect(faculty.id)}
                />
              ))}
            </div>

            <div className="mt-6 flex gap-3">
              <div className="flex-1" aria-hidden="true" />
              <PrimaryButton
                disabled={!canContinueToDepartments}
                onClick={() => setStep(2)}
              >
                Continue
              </PrimaryButton>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="mt-10">
              <h1 className="text-[30px] font-bold leading-tight tracking-[-0.045em] text-slate-950">
                Select your department
              </h1>
              <div className="mt-4 inline-flex max-w-full rounded-full bg-indigo-50 px-3 py-1.5 text-[12px] font-semibold text-indigo-600">
                <span className="truncate">{selectedFacultyData?.name}</span>
              </div>
            </div>

            <div className="mt-7">
              <SearchField
                value={departmentSearch}
                onChange={setDepartmentSearch}
                placeholder="Search department"
              />
            </div>

            <div className="mt-6 flex-1 space-y-3">
              {filteredDepartments.length === 0 ? (
                <EmptyState message="No matching departments are available for this faculty." />
              ) : null}
              {filteredDepartments.map((department) => (
                <SelectRow
                  key={department.id}
                  label={department.name}
                  selected={selectedDepartmentId === department.id}
                  onClick={() => setSelectedDepartmentId(department.id)}
                />
              ))}
            </div>

            <div className="mt-auto flex gap-3 pt-8">
              <SecondaryButton onClick={() => setStep(1)}>Back</SecondaryButton>
              <PrimaryButton
                disabled={!canContinueToAcademicDetails}
                onClick={() => setStep(3)}
              >
                Continue
              </PrimaryButton>
            </div>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div className="mt-10">
              <h1 className="text-[30px] font-bold leading-tight tracking-[-0.045em] text-slate-950">
                Select level and semester
              </h1>
              <p className="mt-3 max-w-[320px] text-[15px] leading-6 text-slate-500">
                Choose your current academic level and semester.
              </p>
            </div>

            <div className="mt-7 flex-1 space-y-7">
              <section>
                <h2 className="text-[13px] font-semibold text-slate-900">
                  Current level
                </h2>
                <div className="mt-3 space-y-3">
                  {data.levels.length === 0 ? (
                    <EmptyState message="No academic levels are available." />
                  ) : null}
                  {data.levels.map((level) => (
                    <SelectRow
                      key={level.id}
                      label={level.name}
                      selected={selectedLevelId === level.id}
                      onClick={() => setSelectedLevelId(level.id)}
                    />
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-[13px] font-semibold text-slate-900">
                  Current semester
                </h2>
                <div className="mt-3 space-y-3">
                  {data.semesters.length === 0 ? (
                    <EmptyState message="No semesters are available." />
                  ) : null}
                  {data.semesters.map((semester) => (
                    <SelectRow
                      key={semester.value}
                      label={semester.label}
                      selected={selectedSemester === semester.value}
                      onClick={() => setSelectedSemester(semester.value)}
                    />
                  ))}
                </div>
              </section>
            </div>

            {saveError ? (
              <p className="mt-6 rounded-2xl bg-rose-50 px-4 py-3 text-[13px] font-semibold leading-5 text-rose-700">
                {saveError}
              </p>
            ) : null}

            <div className="mt-auto flex gap-3 pt-8">
              <SecondaryButton onClick={() => setStep(2)}>Back</SecondaryButton>
              <PrimaryButton
                disabled={!canFinishSetup || isSaving}
                onClick={finishSetup}
              >
                {isSaving ? "Saving..." : "Finish setup"}
              </PrimaryButton>
            </div>
          </>
        ) : null}
      </section>

      <section className="hidden min-h-dvh bg-[linear-gradient(180deg,#ffffff_0%,#f8faff_100%)] text-slate-950 md:flex md:flex-col">
        <header className="flex h-16 shrink-0 items-center border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 sm:px-5 lg:px-8">
          <DesktopBrand />
        </header>

        <div className="flex flex-1 items-center justify-center px-6 py-8 lg:px-10">
          <div className="grid h-[calc(100dvh-8.5rem)] min-h-[620px] w-full max-w-[1120px] overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(79,70,229,0.10)] md:grid-cols-[0.34fr_0.66fr] lg:grid-cols-[0.32fr_0.68fr]">
            <DesktopSidePanel step={step} />

            <div className="no-scrollbar flex min-w-0 flex-col overflow-y-auto px-10 py-10 lg:px-12">
              <div className="flex items-center justify-between">
                <span className="inline-flex rounded-lg bg-indigo-50 px-3 py-1 text-[12px] font-bold text-indigo-600">
                  Step {step} of 3
                </span>
                <StepDots step={step} />
              </div>

              {step === 1 ? (
                <div className="mt-8 flex min-h-0 flex-1 flex-col">
                  <div>
                    <SearchField
                      value={facultySearch}
                      onChange={setFacultySearch}
                      placeholder="Search faculty"
                    />
                  </div>

                  <div className="mt-6 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                    {filteredFaculties.length === 0 ? (
                      <EmptyState message="No matching faculties are available." />
                    ) : null}
                    {filteredFaculties.map((faculty) => (
                      <SelectRow
                        key={faculty.id}
                        label={faculty.name}
                        selected={selectedFacultyId === faculty.id}
                        onClick={() => handleFacultySelect(faculty.id)}
                      />
                    ))}
                  </div>

                  <div className="mt-8 flex justify-end">
                    <button
                      type="button"
                      disabled={!canContinueToDepartments}
                      onClick={() => setStep(2)}
                      className="inline-flex h-12 min-w-[150px] items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[14px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.2)] transition hover:from-indigo-500 hover:to-indigo-700 disabled:cursor-not-allowed disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
                    </button>
                  </div>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="mt-8 flex min-h-0 flex-1 flex-col">
                  <div>
                    <div className="inline-flex max-w-full rounded-full bg-indigo-50 px-3 py-1.5 text-[12px] font-semibold text-indigo-600">
                      <span className="mr-1 text-slate-500">Selected faculty:</span>
                      <span className="truncate">{selectedFacultyData?.name}</span>
                    </div>
                  </div>

                  <div className="mt-5">
                    <SearchField
                      value={departmentSearch}
                      onChange={setDepartmentSearch}
                      placeholder="Search department"
                    />
                  </div>

                  <div className="mt-6 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                    {filteredDepartments.length === 0 ? (
                      <EmptyState message="No matching departments are available for this faculty." />
                    ) : null}
                    {filteredDepartments.map((department) => (
                      <SelectRow
                        key={department.id}
                        label={department.name}
                        selected={selectedDepartmentId === department.id}
                        onClick={() => setSelectedDepartmentId(department.id)}
                      />
                    ))}
                  </div>

                  {saveError ? (
                    <p className="mt-6 rounded-2xl bg-rose-50 px-4 py-3 text-[13px] font-semibold leading-5 text-rose-700">
                      {saveError}
                    </p>
                  ) : null}

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex h-12 min-w-[92px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-[14px] font-semibold text-slate-800 shadow-[0_8px_22px_rgba(15,23,42,0.04)] transition hover:border-indigo-200 hover:bg-indigo-50/40"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!canContinueToAcademicDetails}
                      onClick={() => setStep(3)}
                      className="inline-flex h-12 min-w-[150px] items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[14px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.2)] transition hover:from-indigo-500 hover:to-indigo-700 disabled:cursor-not-allowed disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none"
                    >
                      Continue
                    </button>
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="mt-8 flex min-h-0 flex-1 flex-col">
                  <div className="grid min-h-0 flex-1 gap-8 lg:grid-cols-2">
                    <section className="min-w-0">
                      <h2 className="text-[13px] font-semibold text-slate-900">
                        Current level
                      </h2>
                      <div className="mt-3 space-y-3">
                        {data.levels.length === 0 ? (
                          <EmptyState message="No academic levels are available." />
                        ) : null}
                        {data.levels.map((level) => (
                          <SelectRow
                            key={level.id}
                            label={level.name}
                            selected={selectedLevelId === level.id}
                            onClick={() => setSelectedLevelId(level.id)}
                          />
                        ))}
                      </div>
                    </section>

                    <section className="min-w-0">
                      <h2 className="text-[13px] font-semibold text-slate-900">
                        Current semester
                      </h2>
                      <div className="mt-3 space-y-3">
                        {data.semesters.length === 0 ? (
                          <EmptyState message="No semesters are available." />
                        ) : null}
                        {data.semesters.map((semester) => (
                          <SelectRow
                            key={semester.value}
                            label={semester.label}
                            selected={selectedSemester === semester.value}
                            onClick={() => setSelectedSemester(semester.value)}
                          />
                        ))}
                      </div>
                    </section>
                  </div>

                  {saveError ? (
                    <p className="mt-6 rounded-2xl bg-rose-50 px-4 py-3 text-[13px] font-semibold leading-5 text-rose-700">
                      {saveError}
                    </p>
                  ) : null}

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex h-12 min-w-[92px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-[14px] font-semibold text-slate-800 shadow-[0_8px_22px_rgba(15,23,42,0.04)] transition hover:border-indigo-200 hover:bg-indigo-50/40"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!canFinishSetup || isSaving}
                      onClick={finishSetup}
                      className="inline-flex h-12 min-w-[150px] items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[14px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.2)] transition hover:from-indigo-500 hover:to-indigo-700 disabled:cursor-not-allowed disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none"
                    >
                      {isSaving ? "Saving..." : "Finish setup"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
