"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Mail,
  School,
  UsersRound,
} from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";
import { clientRateLimitedFetch, clampRateLimitedInput } from "@/lib/client-rate-limit";
import { type WaitlistInput, waitlistSchema } from "@/lib/waitlist-schema";

type WaitlistFormState = WaitlistInput;

const infoRows = [
  {
    label: "What we collect",
    text: "Email, university name, and department.",
    icon: Mail,
    tone: "bg-blue-50 text-blue-700",
  },
  {
    label: "Why it matters",
    text: "It helps us prioritize schools, departments, and early resource coverage.",
    icon: School,
    tone: "bg-violet-50 text-violet-700",
  },
  {
    label: "What happens next",
    text: "We use the list for rollout order, access updates, and early invites.",
    icon: ClipboardList,
    tone: "bg-green-50 text-green-700",
  },
] as const;

const reasons = [
  "Get notified when early access opens",
  "Help us know which departments need resources first",
  "Shape the student resource network before launch",
] as const;

export default function WaitlistPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState<WaitlistFormState>({
    email: "",
    universityName: "",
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
    const limits: Record<keyof WaitlistFormState, number> = {
      department: 100,
      email: 254,
      universityName: 140,
    };
    setForm((prev) => ({ ...prev, [key]: clampRateLimitedInput(value, limits[key]) }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setSubmissionWarning("");

    try {
      const parsed = waitlistSchema.safeParse(form);

      if (!parsed.success) {
        const message =
          parsed.error.issues[0]?.message ?? "Check your details and try again.";
        setErrorMessage(message);
        showToast({
          title: "Check your details",
          description: message,
          variant: "error",
        });
        return;
      }

      const response = await clientRateLimitedFetch("/api/waitlist", {
        body: JSON.stringify(parsed.data),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      }, {
        dedupe: true,
        key: `waitlist:${parsed.data.email.toLowerCase()}`,
        limit: 2,
        minIntervalMs: 3000,
        windowMs: 60_000,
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
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-24">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              Join the waitlist
            </p>

            <h1 className="max-w-[680px] text-[2.6rem] font-semibold leading-[1.02] tracking-normal text-[var(--student-text)] sm:text-[3.35rem] lg:text-[3.8rem]">
              Be early to the student resource network.
            </h1>

            <p className="mt-5 max-w-[62ch] text-[15px] leading-8 text-[var(--student-text-muted)] sm:text-[16px]">
              Studora is being built around academic resources, campus feeds,
              uploader profiles, comments, saves, downloads, and tools that help
              students study from the materials they find.
            </p>

            <div className="mt-6 overflow-hidden rounded-[14px] border border-[var(--student-border)] bg-white/80 divide-y divide-[var(--student-border)]">
              {infoRows.map((row) => {
                const Icon = row.icon;

                return (
                  <div key={row.label} className="flex items-start gap-3 px-4 py-3">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${row.tone}`}>
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-accent)]">
                        {row.label}
                      </p>
                      <p className="mt-1 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                        {row.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                Why join
              </p>
              <ul className="grid gap-2">
                {reasons.map((reason) => (
                  <li
                    key={reason}
                    className="flex items-start gap-2.5 text-[12.5px] leading-5 text-[var(--student-text-muted)]"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--student-accent)]" />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4 sm:p-5">
            {submitted ? (
              <div className="flex min-h-[360px] flex-col justify-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-emerald-100 bg-emerald-50">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" strokeWidth={2} />
                </div>
                <h2 className="mt-4 text-[1.55rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)]">
                  You are on the waitlist.
                </h2>
                <p className="mt-2 max-w-[420px] text-[13px] leading-6 text-[var(--student-text-muted)]">
                  We have recorded your interest. This helps us understand where
                  demand is strongest before rollout begins.
                </p>
                {submissionWarning ? (
                  <p className="mt-4 rounded-[11px] bg-amber-50 px-3 py-2.5 text-[12px] leading-5 text-amber-700">
                    {submissionWarning}
                  </p>
                ) : null}
              </div>
            ) : (
              <>
                <div className="mb-5 flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                    <UsersRound className="h-4.5 w-4.5" strokeWidth={2} />
                  </span>
                  <div>
                    <h2 className="text-[1.35rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)]">
                      Enter your details
                    </h2>
                    <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
                      Three fields. This helps us plan early rollout without asking for your matric number.
                    </p>
                  </div>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                      Email
                    </span>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="you@school.edu"
                      className="w-full rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] transition focus:border-[var(--student-accent-border)] focus:bg-white"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                      University
                    </span>
                    <input
                      type="text"
                      required
                      value={form.universityName}
                      onChange={(e) => updateField("universityName", e.target.value)}
                      placeholder="University of Lagos"
                      className="w-full rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] transition focus:border-[var(--student-accent-border)] focus:bg-white"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                      Department
                    </span>
                    <input
                      type="text"
                      required
                      value={form.department}
                      onChange={(e) => updateField("department", e.target.value)}
                      placeholder="Computer Science"
                      className="w-full rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] transition focus:border-[var(--student-accent-border)] focus:bg-white"
                    />
                  </label>

                  <div className="border-t border-[var(--student-border)] pt-4">
                    {errorMessage ? (
                      <p className="mb-3 rounded-[11px] bg-rose-50 px-3 py-2.5 text-[12px] leading-5 text-rose-600">
                        {errorMessage}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting}
                      className="flex w-full items-center justify-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-75"
                    >
                      {isSubmitting ? (
                        <>
                          <Spinner className="size-4 text-white" />
                          Joining waitlist...
                        </>
                      ) : (
                        <>
                          Join waitlist
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </>
                      )}
                    </button>

                    <p className="mt-3 text-center text-[12px] leading-5 text-[var(--student-text-soft)]">
                      We only use these details for rollout and early-access updates.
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
