"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  GraduationCap,
  Landmark,
  LibraryBig,
  Loader2,
  MapPin,
  School,
  Search,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import {
  clampRateLimitedInput,
  clientRateLimitedFetch,
} from "@/lib/client-rate-limit";

type InstitutionTypeValue = "UNIVERSITY" | "POLYTECHNIC" | "COLLEGE_OF_EDUCATION";
type Step = 1 | 2 | 3 | 4 | 5 | 6 | "complete";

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

type OnboardingTerm = {
  id: string;
  name: string;
  session: string;
  semester: number;
  isCurrent: boolean;
};

type OnboardingInstitution = {
  id: string;
  name: string;
  shortName: string | null;
  type: InstitutionTypeValue;
  ownership: string;
  state: string | null;
  city: string | null;
  faculties: OnboardingFaculty[];
  academicLevels: OnboardingLevel[];
  academicTerms: OnboardingTerm[];
};

export type StudentOnboardingData = {
  error: string | null;
  institutionTypes: {
    label: string;
    value: InstitutionTypeValue;
  }[];
  institutions: OnboardingInstitution[];
};

type InitialSelection = {
  institutionType: InstitutionTypeValue;
  institutionId: string;
  facultyId: string;
  departmentId: string;
  levelId: string;
  currentTermId: string;
};

const stepLabels = [
  "Type",
  "Institution",
  "Faculty",
  "Department",
  "Level",
  "Session",
] as const;

const typeIcons: Record<InstitutionTypeValue, LucideIcon> = {
  UNIVERSITY: Landmark,
  POLYTECHNIC: Building2,
  COLLEGE_OF_EDUCATION: School,
};

function matchesSearch(value: string, query: string) {
  return value.toLowerCase().includes(query.trim().toLowerCase());
}

function typeName(value: InstitutionTypeValue) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(" ");
}

function semesterLabel(semester: number) {
  return semester === 2 ? "Second Semester" : "First Semester";
}

function clearStoredHomeFeedSessions() {
  try {
    for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = window.sessionStorage.key(index);

      if (key?.startsWith("studora:student-home-feed")) {
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Session storage can be unavailable in restricted browser modes.
  }
}

function OnboardingLogo() {
  return (
    <Link href="/student" aria-label="Studora home" className="inline-flex w-fit">
      <StudoraLogo compact className="h-9 w-auto text-[var(--student-text)]" />
    </Link>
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
    <label className="flex h-11 items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 text-slate-500 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
      <Search className="h-4 w-4 shrink-0" strokeWidth={2} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full border-none bg-transparent text-sm text-slate-950 outline-none placeholder:text-slate-400"
      />
    </label>
  );
}

function ProgressRail({ step }: { step: Exclude<Step, "complete"> }) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {stepLabels.map((label, index) => {
        const number = index + 1;
        const active = number <= step;
        return (
          <div key={label} className="min-w-0">
            <div
              className={`h-1.5 rounded-full ${
                active ? "bg-indigo-600" : "bg-slate-200"
              }`}
            />
            <p
              className={`mt-2 truncate text-[11px] font-semibold ${
                active ? "text-slate-900" : "text-slate-400"
              }`}
            >
              {label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function OptionButton({
  title,
  subtitle,
  selected,
  onClick,
  icon: Icon,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onClick: () => void;
  icon?: LucideIcon;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`grid min-h-16 w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg border px-3 py-3 text-left transition ${
        selected
          ? "border-indigo-500 bg-indigo-50 text-slate-950"
          : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300"
      }`}
    >
      {Icon ? (
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-md ${
            selected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
      ) : null}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{title}</span>
        {subtitle ? (
          <span className="mt-0.5 block truncate text-xs text-slate-500">
            {subtitle}
          </span>
        ) : null}
      </span>
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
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
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm font-medium text-slate-500">
      {message}
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 last:border-b-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="truncate text-right text-sm font-semibold text-slate-950">
        {value}
      </span>
    </div>
  );
}

function NavButton({
  children,
  onClick,
  disabled,
  variant = "primary",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed ${
        variant === "primary"
          ? "bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400"
          : "border border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 disabled:text-slate-400"
      }`}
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
  const [step, setStep] = useState<Step>(1);
  const [selectedType, setSelectedType] = useState<InstitutionTypeValue>(
    initialSelection.institutionType,
  );
  const [selectedInstitutionId, setSelectedInstitutionId] = useState(
    initialSelection.institutionId,
  );
  const [selectedFacultyId, setSelectedFacultyId] = useState(
    initialSelection.facultyId,
  );
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(
    initialSelection.departmentId,
  );
  const [selectedLevelId, setSelectedLevelId] = useState(initialSelection.levelId);
  const [selectedTermId, setSelectedTermId] = useState(
    initialSelection.currentTermId,
  );
  const [institutionSearch, setInstitutionSearch] = useState("");
  const [facultySearch, setFacultySearch] = useState("");
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const institutionsForType = useMemo(
    () =>
      data.institutions.filter((institution) => institution.type === selectedType),
    [data.institutions, selectedType],
  );
  const filteredInstitutions = useMemo(
    () =>
      institutionsForType.filter((institution) =>
        matchesSearch(
          `${institution.name} ${institution.shortName ?? ""} ${institution.state ?? ""}`,
          institutionSearch,
        ),
      ),
    [institutionSearch, institutionsForType],
  );
  const selectedInstitution = data.institutions.find(
    (institution) => institution.id === selectedInstitutionId,
  );
  const filteredFaculties = useMemo(
    () =>
      (selectedInstitution?.faculties ?? []).filter((faculty) =>
        matchesSearch(faculty.name, facultySearch),
      ),
    [facultySearch, selectedInstitution],
  );
  const selectedFaculty = selectedInstitution?.faculties.find(
    (faculty) => faculty.id === selectedFacultyId,
  );
  const filteredDepartments = useMemo(
    () =>
      (selectedFaculty?.departments ?? []).filter((department) =>
        matchesSearch(department.name, departmentSearch),
      ),
    [departmentSearch, selectedFaculty],
  );
  const selectedDepartment = selectedFaculty?.departments.find(
    (department) => department.id === selectedDepartmentId,
  );
  const selectedLevel = selectedInstitution?.academicLevels.find(
    (level) => level.id === selectedLevelId,
  );
  const selectedTerm = selectedInstitution?.academicTerms.find(
    (term) => term.id === selectedTermId,
  );
  const canFinish = Boolean(
    selectedType &&
      selectedInstitution &&
      selectedFaculty &&
      selectedDepartment &&
      selectedLevel &&
      selectedTerm,
  );

  function resetFromType(type: InstitutionTypeValue) {
    setSelectedType(type);
    setSelectedInstitutionId("");
    setSelectedFacultyId("");
    setSelectedDepartmentId("");
    setSelectedLevelId("");
    setSelectedTermId("");
    setInstitutionSearch("");
    setFacultySearch("");
    setDepartmentSearch("");
  }

  function selectInstitution(id: string) {
    const institution = data.institutions.find((item) => item.id === id);
    setSelectedInstitutionId(id);
    setSelectedFacultyId("");
    setSelectedDepartmentId("");
    setSelectedLevelId("");
    setSelectedTermId(institution?.academicTerms.find((term) => term.isCurrent)?.id ?? "");
    setFacultySearch("");
    setDepartmentSearch("");
  }

  function selectFaculty(id: string) {
    setSelectedFacultyId(id);
    setSelectedDepartmentId("");
    setDepartmentSearch("");
  }

  async function finishSetup() {
    if (
      !selectedInstitution ||
      !selectedFaculty ||
      !selectedDepartment ||
      !selectedLevel ||
      !selectedTerm
    ) {
      setSaveError("Please complete all onboarding selections.");
      return;
    }

    setIsSaving(true);
    setSaveError("");

    try {
      const response = await clientRateLimitedFetch(
        "/api/auth/complete-onboarding",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            institutionId: selectedInstitution.id,
            facultyId: selectedFaculty.id,
            departmentId: selectedDepartment.id,
            levelId: selectedLevel.id,
            currentTermId: selectedTerm.id,
          }),
        },
        {
          key: "complete-onboarding",
          limit: 4,
          minIntervalMs: 1500,
          windowMs: 60_000,
        },
      );
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        redirectTo?: string;
      } | null;

      if (!response.ok) {
        throw new Error(
          payload?.error ?? "We couldn't save your onboarding details. Please try again.",
        );
      }

      setStep("complete");
      clearStoredHomeFeedSessions();
      window.location.replace(payload?.redirectTo ?? "/student/home");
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
      <main className="min-h-dvh bg-slate-50 px-4 py-6 text-slate-950">
        <section className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-xl flex-col justify-center">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Check className="h-6 w-6" strokeWidth={2.6} />
            </div>
            <h1 className="mt-6 text-2xl font-bold tracking-tight">
              Onboarding complete
            </h1>
            <div className="mt-6 rounded-lg border border-slate-200 px-4">
              <SummaryItem label="Institution" value={selectedInstitution?.name ?? ""} />
              <SummaryItem label="Faculty" value={selectedFaculty?.name ?? ""} />
              <SummaryItem label="Department" value={selectedDepartment?.name ?? ""} />
              <SummaryItem label="Level" value={selectedLevel?.name ?? ""} />
              <SummaryItem
                label="Session"
                value={selectedTerm ? `${selectedTerm.session}, ${semesterLabel(selectedTerm.semester)}` : ""}
              />
            </div>
            <Link
              href="/student/home"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Go to dashboard
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const currentStep = step;

  if (data.error) {
    return (
      <main className="min-h-dvh bg-slate-50 px-4 py-6 text-slate-950">
        <section className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-xl flex-col justify-center">
          <div className="rounded-lg border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
            <OnboardingLogo />
            <div className="mt-8 rounded-lg bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {data.error}
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              The page loaded your session, but the institution list could not be
              read from the server. After fixing the production database settings,
              reload this page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Reload onboarding
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <OnboardingLogo />
          <span className="text-xs font-semibold text-slate-500">
            Step {currentStep} of 6
          </span>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[280px_1fr] lg:px-8">
        <aside className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-6 lg:h-fit">
          <ProgressRail step={currentStep} />
          <div className="mt-6 rounded-lg border border-slate-200 px-4">
            <SummaryItem label="Type" value={typeName(selectedType)} />
            <SummaryItem label="Institution" value={selectedInstitution?.shortName ?? selectedInstitution?.name ?? "Not selected"} />
            <SummaryItem label="Faculty" value={selectedFaculty?.name ?? "Not selected"} />
            <SummaryItem label="Department" value={selectedDepartment?.name ?? "Not selected"} />
            <SummaryItem label="Level" value={selectedLevel?.name ?? "Not selected"} />
            <SummaryItem
              label="Session"
              value={selectedTerm ? `${selectedTerm.session}, ${semesterLabel(selectedTerm.semester)}` : "Not selected"}
            />
          </div>
        </aside>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-8">
          {currentStep === 1 ? (
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                  <LibraryBig className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">
                    Select institution type
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Choose the category your school belongs to.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-3">
                {data.institutionTypes.map((item) => {
                  const Icon = typeIcons[item.value];
                  const count = data.institutions.filter(
                    (institution) => institution.type === item.value,
                  ).length;

                  return (
                    <OptionButton
                      key={item.value}
                      title={item.label}
                      subtitle={`${count} available`}
                      icon={Icon}
                      selected={selectedType === item.value}
                      onClick={() => resetFromType(item.value)}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}

          {currentStep === 2 ? (
            <div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold tracking-tight">
                    Select {typeName(selectedType).toLowerCase()}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Pick your current institution.
                  </p>
                </div>
              </div>
              <div className="mt-5">
                <SearchField
                  value={institutionSearch}
                  onChange={(value) =>
                    setInstitutionSearch(clampRateLimitedInput(value, 80))
                  }
                  placeholder="Search institution"
                />
              </div>
              <div className="mt-5 grid max-h-[52vh] gap-3 overflow-y-auto pr-1 lg:grid-cols-2">
                {filteredInstitutions.length === 0 ? (
                  <EmptyState message="No institutions match this selection." />
                ) : null}
                {filteredInstitutions.map((institution) => (
                  <OptionButton
                    key={institution.id}
                    title={institution.name}
                    subtitle={[
                      institution.shortName,
                      institution.ownership,
                      institution.city ?? institution.state,
                    ]
                      .filter(Boolean)
                      .join(" / ")}
                    icon={MapPin}
                    selected={selectedInstitutionId === institution.id}
                    onClick={() => selectInstitution(institution.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {currentStep === 3 ? (
            <div>
              <h1 className="text-xl font-bold tracking-tight">Select faculty</h1>
              <p className="mt-1 text-sm text-slate-500">
                {selectedInstitution?.name}
              </p>
              <div className="mt-5">
                <SearchField
                  value={facultySearch}
                  onChange={(value) =>
                    setFacultySearch(clampRateLimitedInput(value, 80))
                  }
                  placeholder="Search faculty"
                />
              </div>
              <div className="mt-5 grid max-h-[52vh] gap-3 overflow-y-auto pr-1 lg:grid-cols-2">
                {filteredFaculties.length === 0 ? (
                  <EmptyState message="No faculties are available for this institution." />
                ) : null}
                {filteredFaculties.map((faculty) => (
                  <OptionButton
                    key={faculty.id}
                    title={faculty.name}
                    subtitle={`${faculty.departments.length} departments`}
                    icon={GraduationCap}
                    selected={selectedFacultyId === faculty.id}
                    onClick={() => selectFaculty(faculty.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {currentStep === 4 ? (
            <div>
              <h1 className="text-xl font-bold tracking-tight">Select department</h1>
              <p className="mt-1 text-sm text-slate-500">{selectedFaculty?.name}</p>
              <div className="mt-5">
                <SearchField
                  value={departmentSearch}
                  onChange={(value) =>
                    setDepartmentSearch(clampRateLimitedInput(value, 80))
                  }
                  placeholder="Search department"
                />
              </div>
              <div className="mt-5 grid max-h-[52vh] gap-3 overflow-y-auto pr-1 lg:grid-cols-2">
                {filteredDepartments.length === 0 ? (
                  <EmptyState message="No departments are available for this faculty." />
                ) : null}
                {filteredDepartments.map((department) => (
                  <OptionButton
                    key={department.id}
                    title={department.name}
                    icon={School}
                    selected={selectedDepartmentId === department.id}
                    onClick={() => setSelectedDepartmentId(department.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {currentStep === 5 ? (
            <div>
              <h1 className="text-xl font-bold tracking-tight">Select level</h1>
              <p className="mt-1 text-sm text-slate-500">
                Choose your current academic level.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(selectedInstitution?.academicLevels ?? []).length === 0 ? (
                  <EmptyState message="No academic levels are available for this institution." />
                ) : null}
                {(selectedInstitution?.academicLevels ?? []).map((level) => (
                  <OptionButton
                    key={level.id}
                    title={level.name}
                    subtitle={`Rank ${level.rank}`}
                    selected={selectedLevelId === level.id}
                    onClick={() => setSelectedLevelId(level.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {currentStep === 6 ? (
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Select current academic session
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                This sets your active semester and timetable context.
              </p>
              <div className="mt-5 grid max-h-[52vh] gap-3 overflow-y-auto pr-1 lg:grid-cols-2">
                {(selectedInstitution?.academicTerms ?? []).length === 0 ? (
                  <EmptyState message="No academic sessions are available for this institution." />
                ) : null}
                {(selectedInstitution?.academicTerms ?? []).map((term) => (
                  <OptionButton
                    key={term.id}
                    title={`${term.session}, ${semesterLabel(term.semester)}`}
                    subtitle={term.isCurrent ? "Current session" : term.name}
                    selected={selectedTermId === term.id}
                    onClick={() => setSelectedTermId(term.id)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {saveError ? (
            <p className="mt-6 rounded-lg bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {saveError}
            </p>
          ) : null}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <NavButton
              variant="secondary"
              disabled={currentStep === 1 || isSaving}
              onClick={() => setStep((Math.max(1, currentStep - 1) as Step))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </NavButton>

            {currentStep < 6 ? (
              <NavButton
                disabled={
                  (currentStep === 1 && !selectedType) ||
                  (currentStep === 2 && !selectedInstitution) ||
                  (currentStep === 3 && !selectedFaculty) ||
                  (currentStep === 4 && !selectedDepartment) ||
                  (currentStep === 5 && !selectedLevel)
                }
                onClick={() => setStep((Math.min(6, currentStep + 1) as Step))}
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </NavButton>
            ) : (
              <NavButton disabled={!canFinish || isSaving} onClick={finishSetup}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {isSaving ? "Saving" : "Finish setup"}
              </NavButton>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
