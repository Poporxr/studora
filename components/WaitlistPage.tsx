"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Mail,
} from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";

type WaitlistFormState = {
  email: string;
  matricNo: string;
  department: string;
};

const infoRows = [
  {
    label: "What we collect",
    text: "Email, matric number, and department.",
    icon: Mail,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
  {
    label: "Why it matters",
    text: "Helps us understand demand by student segment before launch.",
    icon: GraduationCap,
    iconBg: "bg-cyan-50",
    iconColor: "text-cyan-600",
  },
  {
    label: "What happens next",
    text: "We use the list to plan rollout order and early access invites.",
    icon: ClipboardList,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
] as const;

const reasons = [
  "Get notified when early access opens",
  "Help us see which departments are most interested",
  "Show real demand before wider rollout",
] as const;

export default function WaitlistPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState<WaitlistFormState>({
    email: "",
    matricNo: "",
    department: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submissionWarning, setSubmissionWarning] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function updateField<K extends keyof WaitlistFormState>(
    key: K,
    value: WaitlistFormState[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setSubmissionWarning("");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = (await response.json()) as {
        emailSent?: boolean;
        error?: string;
        success?: boolean;
        warning?: string;
      };

      if (!response.ok) {
        const message = result.error ?? "Something went wrong.";
        setErrorMessage(message);
        showToast({
          title: "Could not join waitlist",
          description: message,
          variant: "error",
        });
        return;
      }

      if (result.emailSent === false) {
        const message =
          result.warning ??
          "Your details were saved, but the confirmation email was not sent.";
        setSubmissionWarning(message);
        setSubmitted(true);
        showToast({
          title: "You joined the waitlist",
          description: message,
          variant: "success",
        });
        return;
      }

      setSubmitted(true);
      showToast({
        title: "You joined the waitlist",
        description: "Your details were saved for rollout and early-access updates.",
        variant: "success",
      });
    } catch {
      const message = "Could not submit the form. Try again.";
      setErrorMessage(message);
      showToast({
        title: "Submission failed",
        description: message,
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.07),transparent_22%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pt-16">
        <section className="grid gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-14">

          {/* ── Left ── */}
          <div className="lg:sticky lg:top-24">
            {/* Eyebrow */}
            <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-indigo-600">
              Join the waitlist
            </div>

            <h1 className="text-[2rem] font-bold leading-[1.08] tracking-[-0.04em] text-slate-950 sm:text-[2.6rem]">
              Show interest.{" "}
              <span className="text-indigo-600">Get in early.</span>
            </h1>

            <p className="mt-3.5 max-w-[360px] text-[14px] leading-[1.75] text-slate-500">
              Join before Studora opens up. We use this to measure real student
              demand and plan rollout by department.
            </p>

            {/* Info rows — consolidated into one card */}
            <div className="mt-7 overflow-hidden rounded-[20px] border border-[#e2e8f0] bg-white shadow-[0_6px_18px_rgba(15,23,42,0.05)]">
              {infoRows.map((row, i) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className={`flex items-start gap-3 px-4 py-4 ${i < infoRows.length - 1 ? "border-b border-slate-100" : ""}`}
                  >
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${row.iconBg}`}>
                      <Icon className={`h-[15px] w-[15px] ${row.iconColor}`} strokeWidth={2.1} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-indigo-500 mb-0.5">
                        {row.label}
                      </p>
                      <p className="text-[13px] leading-[1.55] text-slate-500">
                        {row.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Reasons pill list */}
            <div className="mt-4 rounded-[20px] border border-indigo-200 bg-indigo-50 px-5 py-5">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.09em] text-indigo-600">
                Why join
              </p>
              <ul className="space-y-2.5">
                {reasons.map((r) => (
                  <li key={r} className="flex items-start gap-2.5 text-[13px] font-medium text-indigo-800">
                    <span className="mt-[5px] h-[6px] w-[6px] shrink-0 rounded-full bg-indigo-500" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ── Right: form card ── */}
          <div className="rounded-[28px] border border-[#e2e8f0] bg-white p-7 shadow-[0_24px_64px_rgba(15,23,42,0.08)] sm:p-9">
            {submitted ? (
              /* ── Success state ── */
              <div className="flex min-h-[380px] flex-col items-start justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-emerald-50 border border-emerald-100">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" strokeWidth={2} />
                </div>
                <h2 className="mt-5 text-[1.8rem] font-bold tracking-[-0.04em] text-slate-950">
                  You&apos;re on the waitlist.
                </h2>
                <p className="mt-3 max-w-[380px] text-[14px] leading-[1.75] text-slate-500">
                  We&apos;ve recorded your interest. This helps us understand where
                  demand is strongest before rollout begins.
                </p>
              </div>
            ) : (
              /* ── Form ── */
              <>
                <div className="mb-7">
                  <h2 className="text-[22px] font-bold tracking-[-0.03em] text-slate-950">
                    Enter your details
                  </h2>
                  <p className="mt-1.5 text-[14px] text-slate-500">
                    Three fields — takes less than a minute.
                  </p>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
                      Email
                    </span>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="you@school.edu"
                      className="w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-300 focus:bg-white"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
                      Matric number
                    </span>
                    <input
                      type="text"
                      required
                      value={form.matricNo}
                      onChange={(e) => updateField("matricNo", e.target.value)}
                      placeholder="e.g. 21/SCI/1042"
                      className="w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-300 focus:bg-white"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
                      Department
                    </span>
                    <input
                      type="text"
                      required
                      value={form.department}
                      onChange={(e) => updateField("department", e.target.value)}
                      placeholder="Computer Science"
                      className="w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-300 focus:bg-white"
                    />
                  </label>

                  <div className="pt-2">
                    <div className="mb-4 h-px bg-slate-100" />
                    {errorMessage ? (
                      <p className="mb-4 text-[12px] leading-5 text-rose-600">
                        {errorMessage}
                      </p>
                    ) : null}
                    {submissionWarning ? (
                      <p className="mb-4 text-[12px] leading-5 text-amber-700">
                        {submissionWarning}
                      </p>
                    ) : null}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting}
                      className="flex w-full items-center justify-center gap-2 rounded-[14px] bg-indigo-600 py-3.5 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-indigo-500 disabled:shadow-none disabled:hover:bg-indigo-500"
                    >
                      {isSubmitting ? (
                        <>
                          <Spinner className="size-4 text-white" />
                          Joining waitlist...
                        </>
                      ) : (
                        <>
                          Join waitlist
                          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                        </>
                      )}
                    </button>
                    <p className="mt-4 text-center text-[12px] leading-[1.6] text-slate-400">
                      We only use your details to plan early access rollout.
                      <br />No spam, ever.
                    </p>
                  </div>
                </form>
              </>
            )}
          </div>

        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
