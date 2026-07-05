"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  GraduationCap,
  Landmark,
  Loader2,
  MapPin,
  School,
  Search,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import {
  clampRateLimitedInput,
  clientRateLimitedFetch,
} from "@/lib/client-rate-limit";
import {
  validateDisplayNamePart,
  validateMatricNumberPolicy,
} from "@/lib/student-content-policy";

type InstitutionTypeValue = "UNIVERSITY" | "POLYTECHNIC" | "COLLEGE_OF_EDUCATION";
type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6 | "confirm" | "complete";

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

type SearchSelectOption = {
  id: string;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
};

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
      <StudoraLogo compact className="h-9 w-auto text-slate-950" />
    </Link>
  );
}

function StepHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div>
      <p className="text-[11px] font-black uppercase tracking-[0.12em] text-indigo-600">
        {eyebrow}
      </p>
      <h1 className="mt-3 text-[1.9rem] font-black leading-[1.05] tracking-tight text-slate-950 sm:text-[2.35rem]">
        {title}
      </h1>
      <p className="mt-3 max-w-[54ch] text-[14px] leading-6 text-slate-500">
        {description}
      </p>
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
      className={`grid min-h-16 w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-[16px] border px-3 py-3 text-left transition ${
        selected
          ? "border-indigo-500 bg-indigo-50 text-slate-950 shadow-[0_12px_28px_rgba(79,70,229,0.12)]"
          : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300"
      }`}
    >
      {Icon ? (
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-[12px] ${
            selected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
      ) : null}
      <span className="min-w-0">
        <span className="block truncate text-sm font-black">{title}</span>
        {subtitle ? (
          <span className="mt-0.5 block truncate text-xs font-medium text-slate-500">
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

function SearchSelect({
  emptyMessage,
  label,
  onSearch,
  onSelect,
  options,
  placeholder,
  search,
  selectedId,
}: {
  emptyMessage: string;
  label: string;
  onSearch: (value: string) => void;
  onSelect: (id: string) => void;
  options: SearchSelectOption[];
  placeholder: string;
  search: string;
  selectedId: string;
}) {
  const [open, setOpen] = useState(false);
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative mt-8">
      <label className="mb-2 block text-[12px] font-black uppercase tracking-[0.08em] text-slate-700">
        {label} <span className="text-indigo-600">*</span>
      </label>
      <div
        className={`group flex h-14 items-center gap-3 rounded-[16px] border bg-white px-4 text-slate-500 shadow-sm transition ${
          open
            ? "border-indigo-500 ring-2 ring-indigo-100"
            : "border-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100"
        }`}
      >
        <Search
          className={`h-[18px] w-[18px] shrink-0 ${
            open ? "text-indigo-600" : "group-focus-within:text-indigo-600"
          }`}
          strokeWidth={2.4}
        />
        <input
          aria-controls={listboxId}
          aria-expanded={open}
          aria-haspopup="listbox"
          role="combobox"
          value={search}
          onChange={(event) => {
            onSearch(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="min-w-0 flex-1 border-none bg-transparent text-[15px] font-medium text-slate-950 outline-none placeholder:text-slate-400"
        />
        <span className="h-7 w-px bg-slate-200" />
        <button
          type="button"
          aria-label={open ? "Close options" : "Open options"}
          onClick={() => setOpen((current) => !current)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-slate-600 hover:bg-slate-100"
        >
          <ChevronDown
            className={`h-5 w-5 transition ${open ? "rotate-180" : ""}`}
            strokeWidth={2.4}
          />
        </button>
      </div>

      {open ? (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+10px)] z-20 max-h-[42dvh] overflow-y-auto rounded-[16px] border border-slate-200 bg-white shadow-[0_20px_45px_rgba(15,23,42,0.12)]"
        >
          {options.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm font-semibold text-slate-500">
              {emptyMessage}
            </div>
          ) : null}
          {options.map((option) => {
            const selected = selectedId === option.id;
            const Icon = option.icon;

            return (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onSelect(option.id);
                  onSearch(option.title);
                  setOpen(false);
                }}
                className={`flex min-h-14 w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 ${
                  selected
                    ? "bg-indigo-50 text-slate-950"
                    : "text-slate-800 hover:bg-slate-50"
                }`}
              >
                {Icon ? (
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${
                      selected ? "text-indigo-600" : "text-slate-400"
                    }`}
                    strokeWidth={2.4}
                  />
                ) : null}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">
                    {option.title}
                  </span>
                  {option.subtitle ? (
                    <span className="mt-0.5 block truncate text-xs font-medium text-slate-500">
                      {option.subtitle}
                    </span>
                  ) : null}
                </span>
                {selected ? (
                  <Check
                    className="h-5 w-5 shrink-0 text-indigo-600"
                    strokeWidth={2.8}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function ProfileBasicsField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[12px] font-black uppercase tracking-[0.08em] text-slate-700">
        {label} <span className="text-indigo-600">*</span>
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-14 w-full rounded-[16px] border border-slate-200 bg-white px-4 text-[15px] font-medium text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[16px] border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm font-semibold text-slate-500">
      {message}
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-3 last:border-b-0">
      <span className="text-sm font-medium text-slate-500">{label}</span>
      <span className="min-w-0 truncate text-right text-sm font-black text-slate-950">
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
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-[14px] px-4 text-sm font-black transition disabled:cursor-not-allowed ${
        variant === "primary"
          ? "bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400"
          : "border border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 disabled:text-slate-400"
      }`}
    >
      {children}
    </button>
  );
}

function validateName(value: string, label: "First name" | "Last name") {
  const validation = validateDisplayNamePart(value, label);

  if (!validation.ok) {
    throw new Error(validation.message);
  }

  return validation.value;
}

function validateMatricNumber(value: string) {
  const validation = validateMatricNumberPolicy(value);

  if (!validation.ok) {
    throw new Error(validation.message);
  }

  return validation.value;
}

function previousStep(step: Step): Step {
  if (step === "confirm") return 6;
  if (typeof step === "number") return Math.max(0, step - 1) as Step;
  return 1;
}

function nextStep(step: Exclude<Step, "confirm" | "complete">): Step {
  return step === 6 ? "confirm" : ((step + 1) as Step);
}

export function StudentOnboardingClient({
  data,
  initialSelection,
  needsProfileBasics,
  initialFirstName,
  initialLastName,
}: {
  data: StudentOnboardingData;
  initialSelection: InitialSelection;
  needsProfileBasics: boolean;
  initialFirstName: string;
  initialLastName: string;
}) {
  const [step, setStep] = useState<Step>(needsProfileBasics ? 0 : 1);
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [matricNumber, setMatricNumber] = useState("");
  const [agreed, setAgreed] = useState(false);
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
          `${institution.name} ${institution.shortName ?? ""} ${
            institution.state ?? ""
          }`,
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

  const institutionOptions = filteredInstitutions.map((institution) => ({
    id: institution.id,
    title: institution.name,
    subtitle: [
      institution.shortName,
      institution.ownership,
      institution.city ?? institution.state,
    ]
      .filter(Boolean)
      .join(" / "),
    icon: MapPin,
  }));
  const facultyOptions = filteredFaculties.map((faculty) => ({
    id: faculty.id,
    title: faculty.name,
    subtitle: `${faculty.departments.length} departments`,
    icon: GraduationCap,
  }));
  const departmentOptions = filteredDepartments.map((department) => ({
    id: department.id,
    title: department.name,
    icon: School,
  }));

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

  function canContinueFromStepZero() {
    return Boolean(firstName.trim() && lastName.trim() && matricNumber.trim() && agreed);
  }

  async function saveProfileBasics() {
    setIsSaving(true);
    setSaveError("");

    try {
      const validFirstName = validateName(firstName, "First name");
      const validLastName = validateName(lastName, "Last name");
      const matno = validateMatricNumber(matricNumber);

      if (!agreed) {
        throw new Error("Please agree to the Terms of Service and Privacy Policy to continue.");
      }

      const response = await clientRateLimitedFetch(
        "/api/auth/student-metadata",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matno,
            firstName: validFirstName,
            lastName: validLastName,
            agreed: true,
          }),
        },
        {
          key: "onboarding-profile-basics",
          limit: 4,
          minIntervalMs: 1500,
          windowMs: 60_000,
        },
      );
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not save your profile details. Please try again.");
      }

      setStep(1);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Could not save your profile details. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function canContinueFromCurrentStep() {
    if (step === 1) return Boolean(selectedType);
    if (step === 2) return Boolean(selectedInstitution);
    if (step === 3) return Boolean(selectedFaculty);
    if (step === 4) return Boolean(selectedDepartment);
    if (step === 5) return Boolean(selectedLevel);
    if (step === 6) return Boolean(selectedTerm);
    return false;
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
      <main
        className="min-h-dvh bg-white px-4 py-6 text-slate-950"
        style={{ colorScheme: "light" }}
      >
        <section className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-xl flex-col justify-center">
          <div className="rounded-[20px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-emerald-50 text-emerald-700">
              <Check className="h-6 w-6" strokeWidth={2.6} />
            </div>
            <h1 className="mt-6 text-2xl font-black tracking-tight">
              Onboarding complete
            </h1>
            <div className="mt-6 rounded-[16px] border border-slate-200 px-4">
              <SummaryItem label="Institution" value={selectedInstitution?.name ?? ""} />
              <SummaryItem label="Faculty" value={selectedFaculty?.name ?? ""} />
              <SummaryItem label="Department" value={selectedDepartment?.name ?? ""} />
              <SummaryItem label="Level" value={selectedLevel?.name ?? ""} />
              <SummaryItem
                label="Session"
                value={
                  selectedTerm
                    ? `${selectedTerm.session}, ${semesterLabel(selectedTerm.semester)}`
                    : ""
                }
              />
            </div>
            <Link
              href="/student/home"
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-[14px] bg-indigo-600 px-4 text-sm font-black text-white hover:bg-indigo-700"
            >
              Go to dashboard
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (data.error) {
    return (
      <main
        className="min-h-dvh bg-white px-4 py-6 text-slate-950"
        style={{ colorScheme: "light" }}
      >
        <section className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-xl flex-col justify-center">
          <div className="rounded-[20px] border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
            <OnboardingLogo />
            <div className="mt-8 rounded-[16px] bg-rose-50 px-4 py-3 text-sm font-black text-rose-700">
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
              className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-[14px] bg-indigo-600 px-4 text-sm font-black text-white hover:bg-indigo-700"
            >
              Reload onboarding
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-white text-slate-950" style={{ colorScheme: "light" }}>
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
        <div className="flex items-center lg:px-2">
          <OnboardingLogo />
        </div>
      </header>

      <section className="mx-auto flex min-h-[calc(100dvh-73px)] w-full max-w-2xl flex-col px-4 py-6 sm:px-6 sm:py-8">
        <section className="flex-1">
          {step === 0 ? (
            <div>
              <StepHeader
                eyebrow="Profile basics"
                title="Confirm your details"
                description="Google didn't share everything we need. Confirm your name and add your matric number to continue."
              />
              <div className="mt-6 grid gap-4">
                <ProfileBasicsField
                  label="First name"
                  value={firstName}
                  onChange={(value) => setFirstName(clampRateLimitedInput(value, 60))}
                  placeholder="First name"
                  autoComplete="given-name"
                />
                <ProfileBasicsField
                  label="Last name"
                  value={lastName}
                  onChange={(value) => setLastName(clampRateLimitedInput(value, 60))}
                  placeholder="Last name"
                  autoComplete="family-name"
                />
                <ProfileBasicsField
                  label="Matric number"
                  value={matricNumber}
                  onChange={(value) => setMatricNumber(clampRateLimitedInput(value, 40))}
                  placeholder="Enter your matric number"
                />
              </div>
              <label className="mt-6 flex items-start gap-3 text-[12px] font-medium leading-5 text-slate-500">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 accent-indigo-600"
                />
                <span>
                  I agree to Studora&apos;s{" "}
                  <Link href="/terms" className="font-bold text-indigo-600">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="font-bold text-indigo-600">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            </div>
          ) : null}

          {step === 1 ? (
            <div>
              <StepHeader
                eyebrow="Institution type"
                title="What kind of school are you in?"
                description="This narrows the list so you only see institutions that fit your academic path."
              />
              <div className="mt-6 grid gap-3">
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

          {step === 2 ? (
            <div>
              <StepHeader
                eyebrow={typeName(selectedType)}
                title="Find your school"
                description="Search by name, short name, or location. Your school helps personalize resources and campus context."
              />
              <SearchSelect
                emptyMessage="No institutions match this search."
                label="School"
                onSearch={(value) =>
                  setInstitutionSearch(clampRateLimitedInput(value, 80))
                }
                onSelect={selectInstitution}
                options={institutionOptions}
                placeholder="Search across institutions..."
                search={institutionSearch}
                selectedId={selectedInstitutionId}
              />
            </div>
          ) : null}

          {step === 3 ? (
            <div>
              <StepHeader
                eyebrow="Faculty"
                title="Choose your faculty"
                description="This connects you to the broad academic area your department belongs to."
              />
              <SearchSelect
                emptyMessage="No faculties are available for this institution."
                label="Faculty"
                onSearch={(value) => setFacultySearch(clampRateLimitedInput(value, 80))}
                onSelect={selectFaculty}
                options={facultyOptions}
                placeholder="Search faculties..."
                search={facultySearch}
                selectedId={selectedFacultyId}
              />
            </div>
          ) : null}

          {step === 4 ? (
            <div>
              <StepHeader
                eyebrow="Department"
                title="Select your department"
                description="Your department is the main signal for courses, notes, past questions, and useful uploads."
              />
              <SearchSelect
                emptyMessage="No departments are available for this faculty."
                label="Department"
                onSearch={(value) =>
                  setDepartmentSearch(clampRateLimitedInput(value, 80))
                }
                onSelect={setSelectedDepartmentId}
                options={departmentOptions}
                placeholder="e.g. Computer Science"
                search={departmentSearch}
                selectedId={selectedDepartmentId}
              />
            </div>
          ) : null}

          {step === 5 ? (
            <div>
              <StepHeader
                eyebrow="Level"
                title="What level are you in?"
                description="This keeps recommendations closer to your current year and course load."
              />
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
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

          {step === 6 ? (
            <div>
              <StepHeader
                eyebrow="Session"
                title="Pick your current semester"
                description="This sets the active academic period for feeds, tools, and timetable context."
              />
              <div className="mt-6 grid max-h-[50dvh] gap-3 overflow-y-auto pr-1">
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

          {step === "confirm" ? (
            <div>
              <StepHeader
                eyebrow="Confirm"
                title="Review your academic profile"
                description="Check these details before we personalize your student workspace."
              />
              <div className="mt-6 rounded-[16px] border border-slate-200 px-4">
                <SummaryItem label="Type" value={typeName(selectedType)} />
                <SummaryItem
                  label="Institution"
                  value={selectedInstitution?.name ?? "Not selected"}
                />
                <SummaryItem
                  label="Faculty"
                  value={selectedFaculty?.name ?? "Not selected"}
                />
                <SummaryItem
                  label="Department"
                  value={selectedDepartment?.name ?? "Not selected"}
                />
                <SummaryItem label="Level" value={selectedLevel?.name ?? "Not selected"} />
                <SummaryItem
                  label="Session"
                  value={
                    selectedTerm
                      ? `${selectedTerm.session}, ${semesterLabel(selectedTerm.semester)}`
                      : "Not selected"
                  }
                />
              </div>
            </div>
          ) : null}

          {saveError ? (
            <p className="mt-6 rounded-[16px] bg-rose-50 px-4 py-3 text-sm font-black text-rose-700">
              {saveError}
            </p>
          ) : null}
        </section>

        <div className="mt-4 flex items-center justify-between gap-3">
          <NavButton
            variant="secondary"
            disabled={step === (needsProfileBasics ? 0 : 1) || isSaving}
            onClick={() => setStep(previousStep(step))}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </NavButton>

          {step === "confirm" ? (
            <NavButton disabled={!canFinish || isSaving} onClick={finishSetup}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isSaving ? "Saving" : "Finish setup"}
            </NavButton>
          ) : step === 0 ? (
            <NavButton
              disabled={!canContinueFromStepZero() || isSaving}
              onClick={saveProfileBasics}
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isSaving ? "Saving" : "Continue"}
              {!isSaving ? <ArrowRight className="h-4 w-4" /> : null}
            </NavButton>
          ) : (
            <NavButton
              disabled={!canContinueFromCurrentStep() || isSaving}
              onClick={() => setStep(nextStep(step))}
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </NavButton>
          )}
        </div>
      </section>
    </main>
  );
}
