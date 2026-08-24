import { ArrowRight, Clock, Mail, MessageSquare, School, Send, UsersRound } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";

const topics = [
  "Resource coverage for your school",
  "Account and onboarding support",
  "Bug reports and product feedback",
  "Campus, department, or community partnerships",
] as const;

const contactRows = [
  {
    label: "Email",
    value: "contact@studora.com.ng",
    icon: Mail,
  },
  {
    label: "Response time",
    value: "Within 1 business day",
    icon: Clock,
  },
  {
    label: "Best for",
    value: "Support, feedback, and campus partnerships",
    icon: UsersRound,
  },
] as const;

export default function ContactPage() {
  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-24">
            <p className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              <MessageSquare className="h-3.5 w-3.5" strokeWidth={2} />
              Contact
            </p>

            <h1 className="max-w-[660px] text-[2.6rem] font-semibold leading-[1.02] tracking-normal text-[var(--student-text)] sm:text-[3.35rem] lg:text-[3.8rem]">
              Talk to us about resources, support, or campus access.
            </h1>

            <p className="mt-5 max-w-[62ch] text-[15px] leading-8 text-[var(--student-text-muted)] sm:text-[16px]">
              Reach out if you need help with onboarding, want better resource
              coverage for your school, found a bug, or want to discuss a campus
              or department partnership.
            </p>

            <div className="mt-6 overflow-hidden rounded-[14px] border border-[var(--student-border)] bg-white/80 divide-y divide-[var(--student-border)]">
              {contactRows.map((row) => {
                const Icon = row.icon;

                return (
                  <div key={row.label} className="flex items-center gap-3 px-4 py-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                        {row.label}
                      </p>
                      <p className="truncate text-[12.5px] font-medium text-[var(--student-text)]">
                        {row.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                What you can ask about
              </p>
              <ul className="grid gap-2">
                {topics.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-center gap-2.5 text-[12.5px] leading-5 text-[var(--student-text-muted)]"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--student-accent)]" />
                    {topic}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4 sm:p-5">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-blue-50 text-blue-700">
                <Send className="h-4.5 w-4.5" strokeWidth={2} />
              </span>
              <div>
                <h2 className="text-[1.35rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)]">
                  Send a message
                </h2>
                <p className="mt-1 text-[13px] leading-6 text-[var(--student-text-muted)]">
                  Share enough detail so we can route your message properly.
                </p>
              </div>
            </div>

            <form
              action="mailto:contact@studora.com.ng"
              className="space-y-4"
              encType="text/plain"
              method="post"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                    Full name
                  </span>
                  <input
                    type="text"
                    name="name"
                    placeholder="Your name"
                    className="w-full rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] transition focus:border-[var(--student-accent-border)] focus:bg-white"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                    Email
                  </span>
                  <input
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    className="w-full rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] transition focus:border-[var(--student-accent-border)] focus:bg-white"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                    Topic
                  </span>
                  <select
                    name="topic"
                    className="w-full appearance-none rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] text-[var(--student-text)] outline-none transition focus:border-[var(--student-accent-border)] focus:bg-white"
                  >
                    <option>Resource coverage</option>
                    <option>Support</option>
                    <option>Bug report</option>
                    <option>Feedback</option>
                    <option>Partnership</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                    School or role
                  </span>
                  <input
                    type="text"
                    name="school_or_role"
                    placeholder="Student, department, institution..."
                    className="w-full rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] transition focus:border-[var(--student-accent-border)] focus:bg-white"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                  Message
                </span>
                <textarea
                  rows={6}
                  name="message"
                  placeholder="Tell us what you need help with..."
                  className="w-full resize-none rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[13px] leading-6 text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)] transition focus:border-[var(--student-accent-border)] focus:bg-white"
                />
              </label>

              <div className="flex flex-col gap-3 border-t border-[var(--student-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-[280px] text-[12px] leading-5 text-[var(--student-text-muted)]">
                  We will reply to the email address you provide above.
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
                >
                  Send message
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="mt-16 rounded-[14px] border border-[var(--student-border)] bg-white/80 p-5 text-center sm:mt-20 sm:p-7">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <School className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
          <h2 className="mx-auto mt-4 max-w-[24ch] text-[1.55rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2rem]">
            Want Studora to cover your school better?
          </h2>
          <p className="mx-auto mt-3 max-w-[58ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
            Tell us your university, department, and the types of resources
            students need most. That feedback helps shape what gets prioritized.
          </p>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
