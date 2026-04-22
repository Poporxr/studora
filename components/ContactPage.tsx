import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";

const quickTopics = [
  "Account and onboarding help",
  "Pricing and upgrade questions",
  "Tool feedback and bug reports",
  "Partnership and campus inquiries",
] as const;

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start">
          <div className="max-w-[620px]">
            <p className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Contact
            </p>
            <h1 className="mt-4 text-[2.2rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[3rem]">
              Send a message and we will get back to you.
            </h1>
            <p className="mt-4 text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
              Use the form to reach out about support, pricing, product
              questions, partnerships, or feedback about the student experience.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {quickTopics.map((topic) => (
                <div
                  key={topic}
                  className="rounded-[16px] border border-[var(--student-border)] bg-white/80 px-4 py-3 text-[14px] text-[var(--student-text-muted)] shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
                >
                  {topic}
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-[18px] border border-[var(--student-border)] bg-white/84 p-4 shadow-[0_12px_28px_rgba(15,23,42,0.04)]">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                  <Mail className="h-4.5 w-4.5" strokeWidth={2.1} />
                </span>
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                    Email
                  </p>
                  <p className="mt-1 text-[15px] font-semibold text-[var(--student-text)]">
                    hello@studora.app
                  </p>
                  <p className="mt-1 text-[13.5px] leading-6 text-[var(--student-text-muted)]">
                    Use the form for the fastest way to reach out. We usually
                    reply within 1 to 2 business days.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[24px] border border-[var(--student-border)] bg-white/90 p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)] sm:p-6 lg:sticky lg:top-28">
            <div className="max-w-[34rem]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
                Contact Form
              </p>
              <h2 className="mt-3 text-[1.6rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[1.9rem]">
                Tell us what you need help with.
              </h2>
              <p className="mt-2 text-[14px] leading-7 text-[var(--student-text-muted)]">
                Fill in the details below and send your message directly.
              </p>
            </div>

            <form className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-[var(--student-text)]">
                    Full name
                  </span>
                  <input
                    type="text"
                    placeholder="Your name"
                    className="w-full rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] text-[var(--student-text)] outline-none transition placeholder:text-[var(--student-text-muted)] focus:border-[var(--student-accent-border)] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-[var(--student-text)]">
                    Email address
                  </span>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    className="w-full rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] text-[var(--student-text)] outline-none transition placeholder:text-[var(--student-text-muted)] focus:border-[var(--student-accent-border)] focus:bg-white"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-[var(--student-text)]">
                    Topic
                  </span>
                  <select className="w-full rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] text-[var(--student-text)] outline-none transition focus:border-[var(--student-accent-border)] focus:bg-white">
                    <option>Support</option>
                    <option>Pricing</option>
                    <option>Partnership</option>
                    <option>Feedback</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium text-[var(--student-text)]">
                    School or role
                  </span>
                  <input
                    type="text"
                    placeholder="Student, team, school..."
                    className="w-full rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] text-[var(--student-text)] outline-none transition placeholder:text-[var(--student-text-muted)] focus:border-[var(--student-accent-border)] focus:bg-white"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-2 block text-[13px] font-medium text-[var(--student-text)]">
                  Message
                </span>
                <textarea
                  rows={7}
                  placeholder="Tell us what you need help with..."
                  className="w-full resize-none rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] leading-6 text-[var(--student-text)] outline-none transition placeholder:text-[var(--student-text-muted)] focus:border-[var(--student-accent-border)] focus:bg-white"
                />
              </label>

              <div className="flex flex-col gap-3 border-t border-[var(--student-border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] leading-6 text-[var(--student-text-muted)]">
                  By sending this form, you agree that we can reply to your
                  message through the email address you provide.
                </p>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
                >
                  Send message
                  <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            </form>

            <div className="mt-5 flex flex-col gap-3 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)]/84 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13.5px] text-[var(--student-text-muted)]">
                Need pricing details before sending a message?
              </p>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)]"
              >
                View pricing
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
