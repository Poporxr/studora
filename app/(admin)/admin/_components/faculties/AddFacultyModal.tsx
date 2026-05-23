"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Hash,
  Landmark,
  Plus,
  ScrollText,
  X,
} from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { createFaculty } from "../academic-record-actions";

export type FacultyInstitutionOption = {
  id: string;
  label: string;
};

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

export function AddFacultyModal({
  institutions,
}: {
  institutions: FacultyInstitutionOption[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [isPending, startTransition] = useTransition();

  function closeModal() {
    if (isPending) return;
    setOpen(false);
    setDescription("");
  }

  function submitFaculty(formData: FormData) {
    startTransition(async () => {
      const result = await createFaculty(formData);

      if (result.error) {
        showToast({
          title: "Faculty not created",
          description: result.error,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Faculty created",
        description: "The faculty is now available for departments and courses.",
        variant: "success",
      });
      setOpen(false);
      setDescription("");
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
        Add Faculty
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/78 px-4 py-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-faculty-title"
        >
          <button
            type="button"
            aria-label="Close add faculty modal"
            className="absolute inset-0 cursor-default"
            onClick={closeModal}
          />

          <form
            action={submitFaculty}
            className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[760px] flex-col overflow-hidden rounded-[15px] border border-[#425371] bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_24%),linear-gradient(180deg,#13213b_0%,#0a1224_100%)] shadow-[0_28px_90px_rgba(0,0,0,0.5)]"
          >
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-indigo-400/35 bg-indigo-400/12 text-indigo-300 shadow-[0_0_26px_rgba(99,102,241,0.12)]">
                    <Landmark className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="add-faculty-title"
                      className="text-[19px] font-semibold tracking-[-0.04em] text-slate-50"
                    >
                      Add Faculty
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                      Create a faculty record with the fields required by the schema.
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

              <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:gap-x-6">
                <FieldShell label="University" required>
                  <div className="relative">
                    <Landmark className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      name="universityId"
                      required
                      defaultValue=""
                      className={inputClassName("appearance-none pl-10 pr-9")}
                    >
                      <option value="" disabled>
                        Select university
                      </option>
                      {institutions.map((institution) => (
                        <option key={institution.id} value={institution.id}>
                          {institution.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>

                <FieldShell label="Faculty Code" required hint="Unique within the selected university.">
                  <div className="relative">
                    <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="code"
                      required
                      placeholder="e.g., SCI"
                      className={inputClassName("pl-10 pr-3 uppercase")}
                    />
                  </div>
                </FieldShell>

                <div className="lg:col-span-2">
                  <FieldShell label="Faculty Name" required>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        name="name"
                        required
                        placeholder="Faculty of Science"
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
                        onChange={(event) => setDescription(event.target.value.slice(0, 500))}
                        placeholder="Enter a brief description of the faculty..."
                        className="min-h-[76px] w-full resize-none rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 py-2.5 pl-10 pr-14 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10"
                      />
                      <span className="absolute bottom-2.5 right-3 text-[11px] text-slate-500">
                        {description.length} / 500
                      </span>
                    </div>
                  </FieldShell>
                </div>

                <FieldShell label="Status" required>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-emerald-400" />
                    <select
                      name="status"
                      required
                      defaultValue="active"
                      className={inputClassName("appearance-none pl-10 pr-9")}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>
              </div>

              <div className="mt-4 border-t border-[#263650]" />
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2.5 px-4 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-[9px] border border-[#52617a] bg-transparent px-5 text-[12.5px] font-semibold text-slate-100 transition hover:border-cyan-400/35 hover:bg-white/[0.03] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending || institutions.length === 0}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-4 w-4" strokeWidth={2.3} />
                {isPending ? "Creating..." : "Create Faculty"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
