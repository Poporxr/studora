"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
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
import { createDepartment } from "../academic-record-actions";

export type DepartmentFacultyOption = {
  id: string;
  label: string;
  universityId: string;
  universityLabel: string;
};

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
  const steps = ["Scope", "Details", "Review"];

  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {steps.map((label, index) => {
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

export function AddDepartmentModal({
  faculties,
}: {
  faculties: DepartmentFacultyOption[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [departmentCode, setDepartmentCode] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [step, setStep] = useState<Step>(1);
  const [description, setDescription] = useState("");
  const [selectedFacultyId, setSelectedFacultyId] = useState("");
  const [selectedUniversityId, setSelectedUniversityId] = useState("");
  const [status, setStatus] = useState("active");
  const [isPending, startTransition] = useTransition();

  const universities = useMemo(() => {
    const unique = new Map<string, string>();
    faculties.forEach((faculty) => unique.set(faculty.universityId, faculty.universityLabel));
    return Array.from(unique, ([id, label]) => ({ id, label }));
  }, [faculties]);

  const visibleFaculties = useMemo(
    () => faculties.filter((faculty) => faculty.universityId === selectedUniversityId),
    [faculties, selectedUniversityId],
  );
  const selectedFaculty = faculties.find((faculty) => faculty.id === selectedFacultyId);
  const selectedUniversity = universities.find(
    (university) => university.id === selectedUniversityId,
  );
  const canContinueScope = Boolean(selectedUniversityId && selectedFacultyId);

  function resetModal() {
    setDepartmentCode("");
    setDepartmentName("");
    setDescription("");
    setSelectedFacultyId("");
    setSelectedUniversityId("");
    setStatus("active");
    setStep(1);
  }

  function closeModal() {
    if (isPending) return;
    setOpen(false);
    resetModal();
  }

  function submitDepartment(formData: FormData) {
    startTransition(async () => {
      const result = await createDepartment(formData);

      if (result.error) {
        showToast({
          title: "Department not created",
          description: result.error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Department created",
        description: "The department is now available for course mapping.",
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
        Add Department
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/78 px-4 py-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-department-title"
        >
          <button
            type="button"
            aria-label="Close add department modal"
            className="absolute inset-0 cursor-default"
            onClick={closeModal}
          />

          <form
            action={submitDepartment}
            className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[780px] flex-col overflow-hidden rounded-[15px] border border-[#425371] bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_24%),linear-gradient(180deg,#13213b_0%,#0a1224_100%)] shadow-[0_28px_90px_rgba(0,0,0,0.5)]"
          >
            <input type="hidden" name="code" value={departmentCode} />
            <input type="hidden" name="description" value={description} />
            <input type="hidden" name="facultyId" value={selectedFacultyId} />
            <input type="hidden" name="name" value={departmentName} />
            <input type="hidden" name="status" value={status} />

            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-cyan-400/35 bg-cyan-400/12 text-cyan-300 shadow-[0_0_26px_rgba(34,211,238,0.12)]">
                    <Layers3 className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="add-department-title"
                      className="text-[19px] font-semibold tracking-[-0.04em] text-slate-50"
                    >
                      Add Department
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                      Choose a university first, then select one of its faculties.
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
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <FieldShell label="University" required hint="Only faculties for the selected university appear next.">
                    <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                      {universities.map((university) => (
                        <RadioCard
                          key={university.id}
                          checked={selectedUniversityId === university.id}
                          label={university.label}
                          onSelect={() => {
                            setSelectedUniversityId(university.id);
                            setSelectedFacultyId("");
                          }}
                        />
                      ))}
                    </div>
                  </FieldShell>

                  <FieldShell label="Faculty" required hint="Pick the parent faculty for this department.">
                    <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                      {visibleFaculties.length > 0 ? (
                        visibleFaculties.map((faculty) => (
                          <RadioCard
                            key={faculty.id}
                            checked={selectedFacultyId === faculty.id}
                            description={faculty.universityLabel}
                            label={faculty.label}
                            onSelect={() => setSelectedFacultyId(faculty.id)}
                          />
                        ))
                      ) : (
                        <div className="rounded-[11px] border border-[#263650] bg-[#0b1120]/58 px-3 py-4 text-[12px] text-slate-500">
                          Select a university with faculties.
                        </div>
                      )}
                    </div>
                  </FieldShell>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:gap-x-6">
                  <FieldShell label="Department Code" required>
                    <div className="relative">
                      <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        required
                        value={departmentCode}
                        onChange={(event) => setDepartmentCode(event.target.value)}
                        placeholder="e.g., CSC"
                        className={inputClassName("pl-10 pr-3 uppercase")}
                      />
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
                    <FieldShell label="Department Name" required>
                      <div className="relative">
                        <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          required
                          value={departmentName}
                          onChange={(event) => setDepartmentName(event.target.value)}
                          placeholder="Computer Science"
                          className={inputClassName("pl-10 pr-3")}
                        />
                      </div>
                    </FieldShell>
                  </div>

                  <div className="lg:col-span-2">
                    <FieldShell label="Description" hint="Optional context shown in admin views.">
                      <div className="relative">
                        <ScrollText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <textarea
                          name="description"
                          value={description}
                          onChange={(event) =>
                            setDescription(event.target.value.slice(0, 500))
                          }
                          placeholder="Enter a brief department description..."
                          className="min-h-[76px] w-full resize-none rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 py-2.5 pl-10 pr-14 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10"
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
                <div className="mt-4 rounded-[12px] border border-[#263650] bg-[#0b1120]/58">
                  {[
                    ["University", selectedUniversity?.label ?? "Not selected", Landmark],
                    ["Faculty", selectedFaculty?.label ?? "Not selected", Building2],
                    ["Next", "Confirm the entered department details below, then create.", Check],
                  ].map(([label, value, Icon]) => (
                    <div
                      key={String(label)}
                      className="flex items-start gap-3 border-b border-[#1a2238] px-3 py-3 last:border-b-0"
                    >
                      <Icon className="mt-0.5 h-4 w-4 text-cyan-300" />
                      <div>
                        <p className="text-[11px] text-slate-500">{String(label)}</p>
                        <p className="text-[13px] font-semibold text-slate-100">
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
                  disabled={isPending || (step === 1 && !canContinueScope)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isPending || !canContinueScope}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check className="h-4 w-4" strokeWidth={2.3} />
                  {isPending ? "Creating..." : "Create Department"}
                </button>
              )}
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
