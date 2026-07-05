"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  Check,
  ChevronDown,
  Globe2,
  Hash,
  Landmark,
  MapPin,
  Plus,
  ScrollText,
  X,
} from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { createUniversity } from "../../universities/actions";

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

export function AddUniversityModal() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement | null>(null);
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function resetForm() {
    setDescription("");
    setError("");
    formRef.current?.reset();
  }

  function closeModal() {
    if (isPending) {
      return;
    }

    setOpen(false);
    resetForm();
  }

  function handleSubmit(formData: FormData) {
    setError("");

    startTransition(() => {
      createUniversity(formData)
        .then((result) => {
          if (result.error) {
            setError(result.error);
            showToast({
              title: "University not created",
              description: result.error,
              variant: "error",
            });
            return;
          }

          showToast({
            title: "University created",
            description: "The institution is now available across academic setup.",
            variant: "success",
          });
          setOpen(false);
          resetForm();
          router.refresh();
        })
        .catch((caught: unknown) => {
          const message =
            caught instanceof Error
              ? caught.message
              : "Could not create this university.";

          setError(message);
          showToast({
            title: "University not created",
            description: message,
            variant: "error",
          });
        });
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
        Add University
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/78 px-4 py-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-university-title"
        >
          <button
            type="button"
            aria-label="Close add university modal"
            className="absolute inset-0 cursor-default"
            onClick={closeModal}
          />

          <form
            ref={formRef}
            action={handleSubmit}
            className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[900px] flex-col overflow-hidden rounded-[15px] border border-[#425371] bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_24%),linear-gradient(180deg,#13213b_0%,#0a1224_100%)] shadow-[0_28px_90px_rgba(0,0,0,0.5)]"
          >
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-indigo-400/35 bg-indigo-400/12 text-indigo-300 shadow-[0_0_26px_rgba(99,102,241,0.12)]">
                    <Landmark className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="add-university-title"
                      className="text-[19px] font-semibold tracking-[-0.04em] text-slate-50"
                    >
                      Add University
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                      Create an institution record for onboarding and academic mapping.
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
                <FieldShell label="University Name" required hint="Use the official institution name.">
                  <div className="relative">
                    <Landmark className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="name"
                      required
                      placeholder="University of Lagos"
                      className={inputClassName("pl-10 pr-3")}
                    />
                  </div>
                </FieldShell>

                <FieldShell label="Short Name" required hint="Common abbreviation shown in filters and cards.">
                  <div className="relative">
                    <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="shortName"
                      required
                      placeholder="UNILAG"
                      className={inputClassName("pl-10 pr-3 uppercase")}
                    />
                  </div>
                </FieldShell>

                <FieldShell label="Type" required>
                  <div className="relative">
                    <select
                      name="type"
                      required
                      defaultValue="UNIVERSITY"
                      className={inputClassName("appearance-none px-3 pr-9")}
                    >
                      <option value="UNIVERSITY">University</option>
                      <option value="POLYTECHNIC">Polytechnic</option>
                      <option value="COLLEGE_OF_EDUCATION">College of Education</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>

                <FieldShell label="Ownership" required>
                  <div className="relative">
                    <select
                      name="ownership"
                      required
                      defaultValue="FEDERAL"
                      className={inputClassName("appearance-none px-3 pr-9")}
                    >
                      <option value="FEDERAL">Federal</option>
                      <option value="STATE">State</option>
                      <option value="PRIVATE">Private</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>

                <FieldShell label="City / State" required>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="location"
                      required
                      placeholder="Lagos, Lagos"
                      className={inputClassName("pl-10 pr-3")}
                    />
                  </div>
                </FieldShell>

                <FieldShell label="Website">
                  <div className="relative">
                    <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="website"
                      type="url"
                      placeholder="https://unilag.edu.ng"
                      className={inputClassName("pl-10 pr-3")}
                    />
                  </div>
                </FieldShell>

                <div className="lg:col-span-2">
                  <FieldShell label="Description" hint="Short internal summary for admins.">
                    <div className="relative">
                      <ScrollText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <textarea
                        name="description"
                        value={description}
                        onChange={(event) => setDescription(event.target.value.slice(0, 500))}
                        placeholder="Add notes about this institution..."
                        className="min-h-[76px] w-full resize-none rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 py-2.5 pl-10 pr-14 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10"
                      />
                      <span className="absolute bottom-2.5 right-3 text-[11px] text-slate-500">
                        {description.length} / 500
                      </span>
                    </div>
                  </FieldShell>
                </div>
              </div>

              {error ? (
                <p className="mt-4 rounded-[10px] border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
                  {error}
                </p>
              ) : null}

              <div className="mt-4 border-t border-[#263650]" />
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2.5 px-4 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-[9px] border border-[#52617a] bg-transparent px-5 text-[12.5px] font-semibold text-slate-100 transition hover:border-cyan-400/35 hover:bg-white/[0.03]"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[9px] border border-indigo-400/30 bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-[12.5px] font-semibold text-white shadow-[0_16px_30px_rgba(79,70,229,0.25)] transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-4 w-4" strokeWidth={2.3} />
                {isPending ? "Creating..." : "Create University"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
