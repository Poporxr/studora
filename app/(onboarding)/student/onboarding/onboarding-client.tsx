"use client";

import Link from "next/link";
import { ArrowLeft, Check, Landmark, Layers, ListTree, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { clientRateLimitedFetch, clampRateLimitedInput } from "@/lib/client-rate-limit";
import { validateDisplayNamePart } from "@/lib/student-content-policy";
import { OnboardingSelect } from "./onboarding-select";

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

type FlatDepartment = { id: string; name: string; facultyName: string };



function clearStoredHomeFeedSessions() {
  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith("studora:student-home-feed")) window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage may be unavailable in private browsing.
  }
}
function ErrorBanner({ message }: { message: string }) {
  return message ? <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] leading-5 text-rose-700">{message}</p> : null;
}
function TextField({ label, value, onChange, autoComplete, placeholder }: {
  label: string; value: string; onChange: (value: string) => void; autoComplete: string; placeholder: string;
}) {
  return <label className="block"><span className="mb-1.5 block text-[13px] font-semibold text-slate-700 sm:mb-2 sm:text-sm">{label}</span><input required value={value} maxLength={60} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} placeholder={placeholder} className="h-12 w-full rounded-full sm:rounded-lg border border-slate-200 bg-slate-50 px-5 text-base text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#1d9bf0] focus:ring-2 focus:ring-sky-100 sm:h-14 sm:px-4 sm:text-[15px]" /></label>;
}
function PrimaryButton({ children, loading, disabled, id }: { children: React.ReactNode; loading?: boolean; disabled?: boolean; id: string }) {
  return <button id={id} type="submit" disabled={disabled || loading} className="relative flex h-12 w-full items-center justify-center gap-2 rounded-full sm:rounded-lg bg-[#1d9bf0] px-4 text-sm font-semibold text-white transition hover:bg-[#1a8cd8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d9bf0] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 sm:h-14 sm:text-[15px]">{loading ? <Loader2 size={17} className="absolute left-5 animate-spin" /> : null}{children}</button>;
}
function ReviewRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return <div className="flex items-start gap-3 border-b border-slate-100 px-3 py-3 last:border-0 sm:px-4 sm:py-4"><Icon size={18} className="mt-1 shrink-0 text-slate-400" /><div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-medium leading-5 text-slate-950">{value}</p></div></div>;
}

export function StudentOnboardingClient({
  catalog,
  initialFirstName,
  initialLastName,
}: {
  catalog: OnboardingCatalog;
  initialFirstName: string;
  initialLastName: string;
}) {
  const [step, setStep] = useState<Step>(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [agreed, setAgreed] = useState(false);
  const [step1Error, setStep1Error] = useState("");
  const [step1Loading, setStep1Loading] = useState(false);

  const [selectedInstitution, setSelectedInstitution] = useState<Institution | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<FlatDepartment | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<AcademicLevel | null>(null);

  const [finishError, setFinishError] = useState("");
  const [finishLoading, setFinishLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);


  const institutionOptions = useMemo(
    () =>
      catalog.institutions.map((i) => ({
        id: i.id,
        label: i.name,
        searchText: i.shortName ?? "",
        sublabel: [i.city, i.state]
          .filter(Boolean)
          .join(" · "),
      })),
    [catalog.institutions],
  );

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


  async function handleStep1Continue() {
    if (step1Loading) return;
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
    if (finishLoading || !selectedInstitution || !selectedDepartment) return;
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

  if (catalog.error) {
    return <main className="flex min-h-dvh items-center justify-center bg-white px-5 text-slate-950" style={{ colorScheme: "light" }}><div className="w-full max-w-md space-y-6"><span className="text-2xl font-black tracking-[-0.05em] text-[#1d9bf0]">STUDORA</span><h1 className="text-2xl font-bold">Let&apos;s get you set up</h1><ErrorBanner message={catalog.error} /><button type="button" onClick={() => window.location.reload()} className="h-12 w-full rounded-full sm:rounded-lg bg-[#1d9bf0] text-sm font-semibold text-white sm:h-14">Try again</button></div></main>;
  }
  if (isComplete) {
    return <main className="flex min-h-dvh items-center justify-center bg-white px-5 text-slate-950" style={{ colorScheme: "light" }}><div role="status" className="w-full max-w-md"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check size={22} /></span><h1 className="mt-5 text-2xl font-bold">You&apos;re ready, {firstName}</h1><p className="mt-2 text-sm text-slate-500">Opening your Studora feed...</p></div></main>;
  }

  return <main className="min-h-dvh bg-white text-slate-950" style={{ colorScheme: "light" }}>
    <header className="sticky top-0 z-20 border-b border-slate-100 bg-white px-5 py-3 sm:px-8 sm:py-5">
      <div className="mx-auto flex max-w-5xl items-center justify-between"><span className="text-2xl font-black tracking-[-0.05em] text-[#1d9bf0]">STUDORA</span><span className="text-xs font-medium text-slate-500 sm:text-sm">Account setup <span className="ml-2 text-slate-300">/</span> <span className="ml-2 text-slate-950">{step} of 3</span></span></div>
    </header>
    <div className="mx-auto grid max-w-5xl lg:min-h-[calc(100dvh-80px)] lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="hidden border-r border-slate-100 bg-slate-50/60 px-8 py-16 lg:block">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#1d9bf0]">Welcome to Studora</p>
        <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight">Your campus.<br />Your study space.</h2>
        <p className="mt-4 text-sm leading-6 text-slate-500">Set up your profile to find courses, shared resources, and people at your university.</p>
        <ol className="mt-10 space-y-7">
          {(["About you", "Your university", "Review & finish"] as const).map((label, index) => <li key={label} aria-current={step === index + 1 ? "step" : undefined} className="flex items-center gap-3"><span className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${step >= index + 1 ? "border-[#1d9bf0] bg-[#1d9bf0] text-white" : "border-slate-200 text-slate-400"}`}>{step > index + 1 ? <Check size={14} /> : index + 1}</span><span className={`text-sm ${step === index + 1 ? "font-semibold text-slate-950" : "text-slate-500"}`}>{label}</span></li>)}
        </ol>
      </aside>
      <section className="mx-auto w-full max-w-lg px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:py-12 lg:py-16">
        <div className="mb-6 flex items-center gap-3 sm:mb-8">
          {step > 1 ? <button type="button" aria-label="Previous step" disabled={finishLoading} onClick={() => setStep(step === 3 ? 2 : 1)} className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50"><ArrowLeft size={18} /></button> : null}
          <div className="flex flex-1 gap-1.5" aria-label={`Step ${step} of 3`}>{[1, 2, 3].map(value => <div key={value} className={`h-1 flex-1 rounded-full ${step >= value ? "bg-[#1d9bf0]" : "bg-slate-100"}`} />)}</div>
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="text-[22px] font-bold leading-tight tracking-tight outline-none sm:text-[34px]">{step === 1 ? "Let's start with you" : step === 2 ? "Where do you study?" : "Check your details"}</h1>
        <p className="mb-6 mt-2 text-[13px] leading-5 text-slate-500 sm:mb-8 sm:text-sm sm:leading-6">{step === 1 ? "The name your classmates will see on Studora." : step === 2 ? "Find courses and resources that fit your studies." : "Make sure everything looks right before you continue."}</p>
        {step === 1 ? <form onSubmit={event => { event.preventDefault(); void handleStep1Continue(); }} className="space-y-4 sm:space-y-5">
          <ErrorBanner message={step1Error} />
          <TextField label="First name" value={firstName} onChange={value => setFirstName(clampRateLimitedInput(value, 60))} autoComplete="given-name" placeholder="Your first name" />
          <TextField label="Last name" value={lastName} onChange={value => setLastName(clampRateLimitedInput(value, 60))} autoComplete="family-name" placeholder="Your last name" />
          <div className="flex items-start gap-2.5 py-2 sm:py-3"><input id="onboarding-agreement" type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#1d9bf0]" /><label htmlFor="onboarding-agreement" className="text-xs leading-5 text-slate-500 sm:text-[13px]">I agree to Studora&apos;s <Link href="/terms" className="font-medium text-[#1d9bf0] underline underline-offset-2">Terms of Service</Link> and <Link href="/privacy" className="font-medium text-[#1d9bf0] underline underline-offset-2">Privacy Policy</Link>.</label></div>
          <PrimaryButton id="onboarding-step1-continue" loading={step1Loading} disabled={!firstName.trim() || !lastName.trim() || !agreed}>{step1Loading ? "Saving..." : "Continue"}</PrimaryButton>
        </form> : null}
        {step === 2 ? <form onSubmit={event => { event.preventDefault(); if (isAcademicComplete) setStep(3); }} className="space-y-4 sm:space-y-6">
          <OnboardingSelect label="Institution" placeholder="Choose your institution" selectedId={selectedInstitution?.id} options={institutionOptions} onSelect={selectInstitution} />
          <OnboardingSelect label="Department" placeholder="Choose your department" selectedId={selectedDepartment?.id} options={departmentOptions} onSelect={selectDepartment} />
          <fieldset><legend className="mb-2 text-[13px] font-semibold text-slate-700 sm:text-sm">Academic level <span className="ml-1 text-xs font-normal text-slate-400">Optional</span></legend>
            <div className="grid grid-cols-2 gap-2">{catalog.academicLevels.map(level => <button key={level.id} type="button" aria-pressed={selectedLevel?.id === level.id} onClick={() => selectLevel(level.id)} className={`flex min-h-12 items-center justify-between gap-2 rounded-full sm:rounded-lg border px-3 py-2 text-left text-[13px] font-medium transition sm:min-h-14 sm:px-4 sm:text-sm ${selectedLevel?.id === level.id ? "border-[#1d9bf0] bg-sky-50 text-sky-700" : "border-slate-200 text-slate-700 hover:border-slate-400"}`}><span>{level.name}</span><span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selectedLevel?.id === level.id ? "border-[#1d9bf0] bg-[#1d9bf0] text-white" : "border-slate-300"}`}>{selectedLevel?.id === level.id ? <Check size={10} strokeWidth={3} /> : null}</span></button>)}</div>
            {!catalog.academicLevels.length ? <p className="text-xs leading-5 text-slate-500">You can add your level later in settings.</p> : null}
          </fieldset>
          <div className="pt-2"><PrimaryButton id="onboarding-step2-continue" disabled={!isAcademicComplete}>Review details</PrimaryButton></div>
        </form> : null}
        {step === 3 ? <form onSubmit={event => { event.preventDefault(); void handleComplete(); }} className="space-y-5 sm:space-y-6">
          <ErrorBanner message={finishError} />
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sm font-semibold text-[#1d9bf0] sm:h-12 sm:w-12">{firstName[0]}{lastName[0]}</span><div className="min-w-0"><p className="break-words text-sm font-semibold sm:text-base">{firstName} {lastName}</p><button type="button" disabled={finishLoading} onClick={() => setStep(1)} className="py-1 text-xs font-medium text-[#1d9bf0]">Edit name</button></div></div>
          <div className="overflow-hidden rounded-[28px] sm:rounded-lg border border-slate-200"><ReviewRow icon={Landmark} label="Institution" value={selectedInstitution?.name ?? ""} /><ReviewRow icon={ListTree} label="Department" value={selectedDepartment?.name ?? ""} /><ReviewRow icon={Layers} label="Academic level" value={selectedLevel?.name ?? "Not selected"} /></div>
          <button type="button" disabled={finishLoading} onClick={() => setStep(2)} className="text-xs font-semibold text-[#1d9bf0] sm:text-sm">Edit academic details</button>
          <div className="pt-1"><PrimaryButton id="onboarding-complete-setup" loading={finishLoading} disabled={!isAcademicComplete}>{finishLoading ? "Finishing setup..." : "Start using Studora"}</PrimaryButton></div>
        </form> : null}
      </section>
    </div>
  </main>;
}
