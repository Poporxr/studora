"use client";

import { useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  GripVertical,
  ListChecks,
  Plus,
  ScrollText,
  Tag,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";

const billingCycles = ["Monthly", "Termly", "Yearly", "One-time"] as const;
const currencies = ["NGN", "USD"] as const;
const tiers = ["Free", "Pro", "Premium"] as const;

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
      {hint ? (
        <p className="mt-1.5 text-[11px] leading-4 text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

function inputClassName(extra = "") {
  return `h-9 w-full rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 text-[12.5px] text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10 ${extra}`;
}

export function AddPlanModal() {
  const [open, setOpen] = useState(false);
  const [billingCycle, setBillingCycle] =
    useState<(typeof billingCycles)[number]>("Monthly");
  const [currency, setCurrency] = useState<(typeof currencies)[number]>("NGN");
  const [tier, setTier] = useState<(typeof tiers)[number]>("Pro");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  const [description, setDescription] = useState("");
  const [features, setFeatures] = useState([
    "AI study tools access",
    "Priority resource downloads",
    "Subscription analytics",
  ]);

  function closeModal() {
    setOpen(false);
    setBillingCycle("Monthly");
    setCurrency("NGN");
    setTier("Pro");
    setStatus("Active");
    setDescription("");
    setFeatures([
      "AI study tools access",
      "Priority resource downloads",
      "Subscription analytics",
    ]);
  }

  function updateFeature(index: number, value: string) {
    setFeatures((current) =>
      current.map((feature, featureIndex) =>
        featureIndex === index ? value : feature,
      ),
    );
  }

  function addFeature() {
    setFeatures((current) => [...current, ""]);
  }

  function removeFeature(index: number) {
    setFeatures((current) =>
      current.length > 1
        ? current.filter((_, featureIndex) => featureIndex !== index)
        : current,
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
      >
        <Plus size={14} />
        New Plan
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/82 px-4 py-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-plan-title"
        >
          <button
            type="button"
            aria-label="Close add plan modal"
            className="absolute inset-0 cursor-default"
            onClick={closeModal}
          />

          <form
            onSubmit={(event) => {
              event.preventDefault();
              closeModal();
            }}
            className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[920px] flex-col overflow-hidden rounded-[18px] border border-[#3a4b67] bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_25%),linear-gradient(180deg,#111d35_0%,#080d1d_100%)] shadow-[0_30px_100px_rgba(0,0,0,0.56)]"
          >
            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-4 sm:px-5 lg:px-6 lg:pt-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-emerald-400/30 bg-emerald-400/10 text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.12)]">
                    <WalletCards className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="add-plan-title"
                      className="text-[20px] font-semibold tracking-[-0.04em] text-slate-50"
                    >
                      Create Subscription Plan
                    </h2>
                    <p className="mt-0.5 text-[12px] leading-5 text-slate-400">
                      Add a pricing tier with billing rules, status, and plan benefits.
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

              <div className="mt-4 border-t border-[#263650]" />

              <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:gap-x-6">
                <FieldShell label="Plan Name" required>
                  <div className="relative">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="plan-name"
                      name="planName"
                      required
                      placeholder="e.g., Premium Plan"
                      className={inputClassName("pl-10 pr-3")}
                    />
                  </div>
                </FieldShell>

                <FieldShell label="Price" required>
                  <div className="grid grid-cols-[1fr_92px] overflow-hidden rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 transition focus-within:border-cyan-400/55 focus-within:ring-2 focus-within:ring-cyan-400/10">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-0 top-0 flex h-9 w-10 items-center justify-center border-r border-[#33415f] text-[12px] font-semibold text-slate-300">
                        {currency === "NGN" ? "N" : "$"}
                      </span>
                      <input
                        id="plan-price"
                        name="price"
                        inputMode="decimal"
                        required
                        placeholder="e.g., 9,500"
                        className="h-9 w-full border-0 bg-transparent pl-12 pr-3 text-[12.5px] text-slate-100 outline-none placeholder:text-slate-500"
                      />
                    </div>
                    <div className="relative border-l border-[#33415f]">
                      <select
                        id="plan-currency"
                        name="currency"
                        value={currency}
                        onChange={(event) =>
                          setCurrency(event.target.value as typeof currency)
                        }
                        className="h-9 w-full appearance-none bg-transparent pl-3 pr-8 text-[12px] font-semibold text-slate-200 outline-none"
                      >
                        {currencies.map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                </FieldShell>

                <FieldShell
                  label="Billing Cycle"
                  required
                  hint="Choose how often subscribers are billed."
                >
                  <div className="relative">
                    <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      id="billing-cycle"
                      name="billingCycle"
                      value={billingCycle}
                      onChange={(event) =>
                        setBillingCycle(event.target.value as typeof billingCycle)
                      }
                      className={inputClassName(
                        "appearance-none pl-10 pr-9 text-slate-300",
                      )}
                    >
                      {billingCycles.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </FieldShell>

                <FieldShell
                  label="Plan Tier"
                  required
                  hint="Use tiers to group benefits and reporting."
                >
                  <div className="grid grid-cols-3 overflow-hidden rounded-[8px] border border-[#33415f] bg-[#0b1120]/62">
                    {tiers.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setTier(item)}
                        aria-pressed={tier === item}
                        className={`h-9 border-r border-[#33415f] px-2 text-[11.5px] font-semibold transition last:border-r-0 ${
                          tier === item
                            ? "bg-indigo-500/16 text-slate-50 ring-1 ring-inset ring-indigo-400"
                            : "text-slate-300 hover:bg-white/[0.03] hover:text-slate-100"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <input type="hidden" name="tier" value={tier} />
                </FieldShell>

                <div className="lg:col-span-2">
                  <FieldShell label="Description" hint="Optional">
                    <div className="relative">
                      <ScrollText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <textarea
                        id="plan-description"
                        name="description"
                        value={description}
                        onChange={(event) =>
                          setDescription(event.target.value.slice(0, 200))
                        }
                        placeholder="Describe what is included in this plan..."
                        className="min-h-[76px] w-full resize-none rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 py-2.5 pl-10 pr-14 text-[12.5px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/55 focus:ring-2 focus:ring-cyan-400/10"
                      />
                      <span className="absolute bottom-2.5 right-3 text-[11px] text-slate-500">
                        {description.length} / 200
                      </span>
                    </div>
                  </FieldShell>
                </div>

                <div className="lg:col-span-2">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h3 className="text-[12.5px] font-semibold text-slate-100">
                        Features / Benefits
                      </h3>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Add the key access points included with this plan.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addFeature}
                      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-[8px] border border-emerald-400/25 bg-emerald-400/10 px-3 text-[11.5px] font-semibold text-emerald-200 transition hover:border-emerald-300/40 hover:bg-emerald-400/14"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Add Feature
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {features.map((feature, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-[1fr_38px] gap-2 sm:grid-cols-[1fr_40px]"
                      >
                        <div className="flex h-9 items-center rounded-[8px] border border-[#33415f] bg-[#0b1120]/62">
                          <GripVertical className="ml-2.5 h-4 w-4 shrink-0 text-slate-500" />
                          <CheckCircle2 className="ml-2.5 h-4 w-4 shrink-0 text-emerald-300" />
                          <input
                            name="features"
                            value={feature}
                            onChange={(event) =>
                              updateFeature(index, event.target.value)
                            }
                            placeholder="Enter plan feature"
                            className="h-full min-w-0 flex-1 border-0 bg-transparent px-3 text-[12.5px] text-slate-100 outline-none placeholder:text-slate-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFeature(index)}
                          aria-label={`Remove feature ${index + 1}`}
                          className="inline-flex h-9 items-center justify-center rounded-[8px] border border-[#33415f] bg-[#0b1120]/62 text-rose-300 transition hover:border-rose-400/35 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={2} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <div className="grid gap-3 rounded-[12px] border border-[#263650] bg-[#0b1120]/42 p-3 sm:grid-cols-[1fr_280px] sm:items-center">
                    <div>
                      <h3 className="text-[12.5px] font-semibold text-slate-100">
                        Plan Status
                      </h3>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Set whether this plan is visible for new subscriptions.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 overflow-hidden rounded-[9px] border border-[#33415f] bg-[#080d1d]">
                      {(["Active", "Inactive"] as const).map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setStatus(item)}
                          aria-pressed={status === item}
                          className={`inline-flex h-9 items-center justify-center gap-2 text-[12px] font-semibold transition ${
                            status === item
                              ? item === "Active"
                                ? "bg-emerald-400/12 text-emerald-200 ring-1 ring-inset ring-emerald-400/40"
                                : "bg-slate-500/12 text-slate-200 ring-1 ring-inset ring-slate-400/25"
                              : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              item === "Active" ? "bg-emerald-400" : "bg-slate-500"
                            }`}
                          />
                          {item}
                        </button>
                      ))}
                    </div>
                    <input type="hidden" name="status" value={status} />
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-[#263650]" />
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2.5 px-4 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:px-6">
              <div className="inline-flex items-center gap-2 text-[11px] text-slate-500">
                <ListChecks className="h-3.5 w-3.5 text-slate-500" />
                Review pricing before publishing the plan.
              </div>

              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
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
                  Create Plan
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
