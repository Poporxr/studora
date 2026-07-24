"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Landmark,
  Layers,
  ListTree,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import { clientRateLimitedFetch, clampRateLimitedInput } from "@/lib/client-rate-limit";
import { validateDisplayNamePart } from "@/lib/student-content-policy";

// ─── Types ────────────────────────────────────────────────────────────────────

type InstitutionTypeValue = "UNIVERSITY" | "POLYTECHNIC" | "COLLEGE_OF_EDUCATION";

type Department = { id: string; name: string };
type Faculty = { id: string; name: string; departments: Department[] };
type AcademicLevel = { id: string; name: string; rank: number };
type Institution = {
  id: string;
  name: string;
  shortName: string | null;
  type: InstitutionTypeValue;
  ownership: string;
  state: string | null;
  city: string | null;
};

export type OnboardingCatalog = {
  error: string | null;
  institutions: Institution[];
  faculties: Faculty[];
  academicLevels: AcademicLevel[];
};

type Step = 1 | 2 | 3;

// Flat department with faculty name for display (mirrors mobile's flattenedDepartments)
type FlatDepartment = { id: string; name: string; facultyName: string };

// ─── Helpers ─────────────────────────────────────────────────────────────────

const institutionTypeLabels: Record<InstitutionTypeValue, string> = {
  UNIVERSITY: "University",
  POLYTECHNIC: "Polytechnic",
  COLLEGE_OF_EDUCATION: "College of Education",
};

function matches(text: string, query: string) {
  return text.toLowerCase().includes(query.trim().toLowerCase());
}

function clearStoredHomeFeedSessions() {
  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith("studora:student-home-feed")) {
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Session storage unavailable in restricted browser modes
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function OnboardingLogo() {
  return (
    <Link href="/student" aria-label="Studora home" className="inline-flex w-fit">
      <StudoraLogo compact className="h-9 w-auto text-slate-950" />
    </Link>
  );
}

/** Animated 3-segment progress bar — mirrors the mobile StepLine component */
function ProgressBar({ step }: { step: Step }) {
  return (
    <div className="flex gap-1.5">
      {([1, 2, 3] as const).map((s) => (
        <div
          key={s}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className="h-full rounded-full bg-indigo-600 transition-[width] duration-300 ease-out"
            style={{ width: step >= s ? "100%" : "0%" }}
          />
        </div>
      ))}
    </div>
  );
}

function StepHeader({
  step,
  title,
  subtitle,
  onBack,
}: {
  step: Step;
  title: string;
  subtitle: string;
  onBack?: () => void;
}) {
  return (
    <div className="mb-8">
      {/* Back button row */}
      <div className="mb-5 flex items-center gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        ) : (
          <div className="h-9 w-9" />
        )}
        <ProgressBar step={step} />
      </div>

      {/* Step eyebrow */}
      <p className="mb-2 text-[11px] font-black uppercase tracking-[0.12em] text-indigo-600">
        Step {step} of 3
      </p>

      <h1 className="text-[1.85rem] font-black leading-[1.08] tracking-tight text-slate-950 sm:text-[2.2rem]">
        {title}
      </h1>
      <p className="mt-2.5 text-[14px] leading-6 text-slate-500">{subtitle}</p>
    </div>
  );
}

/** Styled text input — mirrors mobile's AuthTextField */
function TextField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[12px] font-black uppercase tracking-[0.08em] text-slate-700">
        {label} <span className="text-indigo-600">*</span>
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-4 text-[15px] font-medium text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}

/** Agreement checkbox — mirrors mobile's AgreementCheckbox */
function AgreementCheckbox({
  checked,
  onToggle,
}: {
  checked: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <div
        onClick={() => onToggle(!checked)}
        className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 cursor-pointer items-center justify-center rounded-[7px] border transition ${
          checked
            ? "border-indigo-600 bg-indigo-600"
            : "border-slate-300 bg-white"
        }`}
        role="checkbox"
        aria-checked={checked}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") onToggle(!checked);
        }}
      >
        {checked ? <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} /> : null}
      </div>
      <span className="text-[13px] font-medium leading-[20px] text-slate-500">
        I agree to Studora&apos;s{" "}
        <Link href="/terms" className="font-bold text-indigo-600 hover:underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="font-bold text-indigo-600 hover:underline">
          Privacy Policy
        </Link>
        .
      </span>
    </label>
  );
}

/** Error banner — mirrors mobile's AuthErrorBanner */
function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3">
      <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
      <p className="text-[13.5px] font-semibold text-rose-700">{message}</p>
    </div>
  );
}

/** Primary action button */
function PrimaryButton({
  children,
  onClick,
  disabled,
  loading,
  id,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 text-[15px] font-black text-white shadow-[0_4px_16px_rgba(79,70,229,0.28)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

/** Searchable combobox — mirrors mobile's SelectSheet but web-native */
function SearchSelect({
  label,
  placeholder,
  value,
  options,
  onSelect,
  emptyMessage,
}: {
  label: string;
  placeholder: string;
  value: string; // display value of selected option
  options: { id: string; label: string; sublabel?: string }[];
  onSelect: (id: string) => void;
  emptyMessage: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filtered = useMemo(
    () =>
      query.trim()
        ? options.filter(
            (o) => matches(o.label, query) || (o.sublabel ? matches(o.sublabel, query) : false),
          )
        : options,
    [options, query],
  );

  function openDropdown() {
    setOpen(true);
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function pick(id: string) {
    onSelect(id);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={rootRef} className="relative">
      <span className="mb-2 block text-[12px] font-black uppercase tracking-[0.08em] text-slate-700">
        {label} <span className="text-indigo-600">*</span>
      </span>

      {/* Trigger */}
      <button
        type="button"
        onClick={openDropdown}
        className={`flex h-14 w-full items-center gap-3 rounded-2xl border bg-white px-4 text-left shadow-sm transition ${
          open
            ? "border-indigo-500 ring-2 ring-indigo-100"
            : "border-slate-200 hover:border-indigo-300"
        }`}
      >
        <Search className={`h-[18px] w-[18px] shrink-0 ${value ? "text-indigo-600" : "text-slate-400"}`} strokeWidth={2.4} />
        <span className={`min-w-0 flex-1 truncate text-[15px] font-medium ${value ? "text-slate-950" : "text-slate-400"}`}>
          {value || placeholder}
        </span>
        {value ? (
          <Check className="h-[18px] w-[18px] shrink-0 text-indigo-600" strokeWidth={2.6} />
        ) : (
          <ChevronDown className="h-[18px] w-[18px] shrink-0 text-slate-400" strokeWidth={2.4} />
        )}
      </button>

      {/* Dropdown */}
      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_48px_rgba(15,23,42,0.14)]">
          {/* Search input inside dropdown */}
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2.4} />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(clampRateLimitedInput(e.target.value, 80))}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-slate-950 outline-none placeholder:text-slate-400"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} className="text-slate-400 hover:text-slate-600">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Options list */}
          <div className="max-h-[42dvh] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm font-semibold text-slate-400">
                {emptyMessage}
              </div>
            ) : (
              filtered.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => pick(o.id)}
                  className="flex w-full items-center gap-3 border-b border-slate-50 px-4 py-3.5 text-left last:border-b-0 hover:bg-slate-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold text-slate-950">
                      {o.label}
                    </span>
                    {o.sublabel ? (
                      <span className="mt-0.5 block truncate text-[12px] font-medium text-slate-400">
                        {o.sublabel}
                      </span>
                    ) : null}
                  </span>
                  {/* Selected checkmark */}
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                    false ? "border-indigo-600 bg-indigo-600" : "border-slate-200"
                  }`} />
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Level option button — mirrors mobile's SelectSheet item for levels */
function LevelButton({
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
      className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
        selected
          ? "border-indigo-500 bg-indigo-50 shadow-[0_8px_20px_rgba(79,70,229,0.12)]"
          : "border-slate-200 bg-white hover:border-indigo-300"
      }`}
    >
      <span className="min-w-0 flex-1 text-[14.5px] font-bold text-slate-950">
        {label}
      </span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
          selected ? "border-indigo-600 bg-indigo-600" : "border-slate-300"
        }`}
      >
        {selected ? <Check className="h-3 w-3 text-white" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

/** Review row — mirrors mobile's finish.tsx card rows */
function ReviewRow({
  icon: Icon,
  label,
  value,
  isLast,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-3 px-4 py-4 ${!isLast ? "border-b border-slate-100" : ""}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50">
        <Icon className="h-[18px] w-[18px] text-indigo-600" strokeWidth={2.2} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-[14.5px] font-bold text-slate-950">{value}</p>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function StudentOnboardingClient({
  catalog,
  initialFirstName,
  initialLastName,
}: {
  catalog: OnboardingCatalog;
  initialFirstName: string;
  initialLastName: string;
}) {
  // ── Step state ──
  const [step, setStep] = useState<Step>(1);

  // ── Step 1: Profile basics ──
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [agreed, setAgreed] = useState(false);
  const [step1Error, setStep1Error] = useState("");
  const [step1Loading, setStep1Loading] = useState(false);

  // ── Step 2: Academic profile ──
  const [selectedInstitution, setSelectedInstitution] = useState<Institution | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<FlatDepartment | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<AcademicLevel | null>(null);

  // ── Step 3: Finish ──
  const [finishError, setFinishError] = useState("");
  const [finishLoading, setFinishLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  // ── Derived catalog data ──

  // Flat institution options with type + location sublabel (like mobile)
  const institutionOptions = useMemo(
    () =>
      catalog.institutions.map((i) => ({
        id: i.id,
        label: i.name,
        sublabel: [institutionTypeLabels[i.type], i.city, i.state]
          .filter(Boolean)
          .join(" · "),
      })),
    [catalog.institutions],
  );

  // Flat departments across all faculties (like mobile's flattenedDepartments)
  const flatDepartments = useMemo<FlatDepartment[]>(
    () =>
      catalog.faculties.flatMap((faculty) =>
        faculty.departments.map((dept) => ({
          id: dept.id,
          name: dept.name,
          facultyName: faculty.name,
        })),
      ),
    [catalog.faculties],
  );

  const departmentOptions = useMemo(
    () =>
      flatDepartments.map((d) => ({
        id: d.id,
        label: d.name,
        sublabel: d.facultyName,
      })),
    [flatDepartments],
  );

  const isAcademicComplete = Boolean(selectedInstitution && selectedDepartment);

  // ── Handlers ──

  async function handleStep1Continue() {
    setStep1Error("");
    setStep1Loading(true);

    try {
      const firstValidation = validateDisplayNamePart(firstName.trim(), "First name");
      if (!firstValidation.ok) throw new Error(firstValidation.message);

      const lastValidation = validateDisplayNamePart(lastName.trim(), "Last name");
      if (!lastValidation.ok) throw new Error(lastValidation.message);

      if (!agreed) {
        throw new Error("Please agree to the Terms of Service and Privacy Policy to continue.");
      }

      const response = await clientRateLimitedFetch(
        "/api/auth/student-metadata",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: firstValidation.value,
            lastName: lastValidation.value,
            agreed: true,
          }),
        },
        { key: "onboarding-step1", limit: 4, minIntervalMs: 1500, windowMs: 60_000 },
      );

      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "We couldn't save your details. Please try again.");
      }

      setStep(2);
    } catch (err) {
      setStep1Error(err instanceof Error ? err.message : "We couldn't save your details. Please try again.");
    } finally {
      setStep1Loading(false);
    }
  }

  async function handleComplete() {
    if (!selectedInstitution || !selectedDepartment) return;
    setFinishError("");
    setFinishLoading(true);

    try {
      const response = await clientRateLimitedFetch(
        "/api/auth/complete-onboarding",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            institutionId: selectedInstitution.id,
            departmentId: selectedDepartment.id,
            ...(selectedLevel ? { levelId: selectedLevel.id } : {}),
          }),
        },
        { key: "onboarding-complete", limit: 4, minIntervalMs: 1500, windowMs: 60_000 },
      );

      const data = (await response.json().catch(() => null)) as {
        error?: string;
        redirectTo?: string;
      } | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "We couldn't complete your setup. Please try again.");
      }

      setIsComplete(true);
      clearStoredHomeFeedSessions();
      window.location.replace(data?.redirectTo ?? "/student/home");
    } catch (err) {
      setFinishError(err instanceof Error ? err.message : "We couldn't complete your setup. Please try again.");
    } finally {
      setFinishLoading(false);
    }
  }

  function selectInstitution(id: string) {
    const found = catalog.institutions.find((i) => i.id === id);
    if (found) setSelectedInstitution(found);
  }

  function selectDepartment(id: string) {
    const found = flatDepartments.find((d) => d.id === id);
    if (found) setSelectedDepartment(found);
  }

  function selectLevel(id: string) {
    const found = catalog.academicLevels.find((l) => l.id === id);
    if (found) {
      // Toggle — clicking again deselects (level is optional, mirrors mobile)
      setSelectedLevel((prev) => (prev?.id === id ? null : found));
    }
  }

  // ── Catalog error state ──
  if (catalog.error) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-white px-4 py-6 text-slate-950" style={{ colorScheme: "light" }}>
        <div className="w-full max-w-md rounded-[20px] border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
          <OnboardingLogo />
          <div className="mt-8 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            {catalog.error}
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 text-sm font-black text-white hover:bg-indigo-700"
          >
            Reload
          </button>
        </div>
      </main>
    );
  }

  // ── Complete state ──
  if (isComplete) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-white px-4 py-6" style={{ colorScheme: "light" }}>
        <div className="w-full max-w-md rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
            <Check className="h-6 w-6 text-emerald-600" strokeWidth={2.6} />
          </div>
          <h1 className="mt-5 text-2xl font-black tracking-tight text-slate-950">
            {firstName ? `You're all set, ${firstName}` : "You're all set"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">Redirecting you to your dashboard…</p>
          <div className="mt-5 flex items-center gap-2 text-sm text-indigo-600">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="font-semibold">Loading…</span>
          </div>
        </div>
      </main>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-dvh bg-white text-slate-950" style={{ colorScheme: "light" }}>
      {/* Top nav */}
      <header className="border-b border-slate-100 bg-white/80 px-4 py-3.5 backdrop-blur-sm sm:px-6">
        <div className="flex items-center justify-between lg:px-2">
          <OnboardingLogo />
          <span className="text-[13px] font-semibold text-slate-400">
            Step {step} of 3
          </span>
        </div>
      </header>

      <section className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6 sm:py-12">

        {/* ─── STEP 1: Profile basics ──────────────────────────────────────── */}
        {step === 1 ? (
          <div>
            <StepHeader
              step={1}
              title="Let's get you set up"
              subtitle="Tell us a bit about yourself to personalise your Studora experience."
            />

            <div className="grid gap-4">
              <ErrorBanner message={step1Error} />

              <TextField
                label="First name"
                value={firstName}
                onChange={(v) => setFirstName(clampRateLimitedInput(v, 60))}
                placeholder="Ada"
                autoComplete="given-name"
              />
              <TextField
                label="Last name"
                value={lastName}
                onChange={(v) => setLastName(clampRateLimitedInput(v, 60))}
                placeholder="Lovelace"
                autoComplete="family-name"
              />
            </div>

            <div className="mt-6">
              <AgreementCheckbox checked={agreed} onToggle={setAgreed} />
            </div>

            <div className="mt-8">
              <PrimaryButton
                id="onboarding-step1-continue"
                onClick={handleStep1Continue}
                disabled={!firstName.trim() || !lastName.trim() || !agreed}
                loading={step1Loading}
              >
                {step1Loading ? "Saving…" : "Continue"}
              </PrimaryButton>
            </div>
          </div>
        ) : null}

        {/* ─── STEP 2: Academic profile ─────────────────────────────────────── */}
        {step === 2 ? (
          <div>
            <StepHeader
              step={2}
              title="Your academic profile"
              subtitle="This helps us show you the right courses and materials."
              onBack={() => setStep(1)}
            />

            <div className="grid gap-6">
              <SearchSelect
                label="Institution"
                placeholder="Search for your institution"
                value={selectedInstitution?.name ?? ""}
                options={institutionOptions}
                onSelect={selectInstitution}
                emptyMessage="No institutions match your search."
              />

              <SearchSelect
                label="Department"
                placeholder="Search for your department"
                value={selectedDepartment?.name ?? ""}
                options={departmentOptions}
                onSelect={selectDepartment}
                emptyMessage="No departments match your search."
              />

              {/* Academic level — optional, mirrors mobile */}
              <div>
                <span className="mb-2 block text-[12px] font-black uppercase tracking-[0.08em] text-slate-700">
                  Academic level{" "}
                  <span className="font-medium normal-case tracking-normal text-slate-400">
                    (optional)
                  </span>
                </span>
                {catalog.academicLevels.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm font-semibold text-slate-400">
                    No academic levels available.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {catalog.academicLevels.map((level) => (
                      <LevelButton
                        key={level.id}
                        label={level.name}
                        selected={selectedLevel?.id === level.id}
                        onClick={() => selectLevel(level.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8">
              <PrimaryButton
                id="onboarding-step2-continue"
                onClick={() => setStep(3)}
                disabled={!isAcademicComplete}
              >
                Continue
              </PrimaryButton>
            </div>
          </div>
        ) : null}

        {/* ─── STEP 3: Review & finish ──────────────────────────────────────── */}
        {step === 3 ? (
          <div>
            <StepHeader
              step={3}
              title={firstName ? `You're all set, ${firstName}` : "You're all set"}
              subtitle="Review your academic profile before we finish setting up your account."
              onBack={() => setStep(2)}
            />

            <ErrorBanner message={finishError} />

            {/* Summary card — mirrors mobile finish.tsx card */}
            <div className="overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-sm">
              <ReviewRow
                icon={Landmark}
                label="Institution"
                value={selectedInstitution?.name ?? ""}
              />
              <ReviewRow
                icon={ListTree}
                label="Department"
                value={selectedDepartment?.name ?? ""}
              />
              {selectedLevel ? (
                <ReviewRow
                  icon={Layers}
                  label="Academic level"
                  value={selectedLevel.name}
                  isLast
                />
              ) : (
                <div className="flex items-center gap-3 px-4 py-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50">
                    <Layers className="h-[18px] w-[18px] text-slate-300" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-black uppercase tracking-wide text-slate-300">Academic level</p>
                    <p className="mt-0.5 text-[13px] font-medium italic text-slate-300">Not selected</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8">
              <PrimaryButton
                id="onboarding-complete-setup"
                onClick={handleComplete}
                disabled={!isAcademicComplete || finishLoading}
                loading={finishLoading}
              >
                {finishLoading ? "Setting up your account…" : "Complete setup"}
              </PrimaryButton>
            </div>
          </div>
        ) : null}

      </section>
    </main>
  );
}
