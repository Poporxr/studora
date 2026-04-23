import Link from "next/link";
import { ArrowRight, Mail, Clock, MessageSquare } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";

const topics = [
  "Account and onboarding",
  "Pricing and upgrades",
  "Bug reports and feedback",
  "Campus and partnerships",
] as const;

export default function ContactPage() {
  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.07),transparent_22%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pt-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-16">

          {/* ── Left ── */}
          <div className="lg:sticky lg:top-24">

            {/* Eyebrow */}
            <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-indigo-600">
              <MessageSquare className="h-3 w-3" strokeWidth={2} />
              Contact
            </div>

            {/* Heading */}
            <h1 className="text-[2.4rem] font-bold leading-[1.05] tracking-[-0.04em] text-slate-950 sm:text-[3rem] lg:text-[3.4rem]">
              Let's talk.{" "}
              <span className="text-indigo-600">We're here.</span>
            </h1>

            <p className="mt-4 text-[15px] leading-7 text-slate-500 max-w-[360px]">
              Reach out about support, pricing, partnerships, or anything about the student experience. We reply within one business day.
            </p>

            {/* Contact rows */}
            <div className="mt-8 divide-y divide-slate-100">
              <div className="flex items-center gap-3.5 py-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-indigo-50 border border-indigo-100">
                  <Mail className="h-4 w-4 text-indigo-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Email</p>
                  <p className="text-[14px] font-semibold text-slate-900">hello@studora.app</p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 py-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-indigo-50 border border-indigo-100">
                  <Clock className="h-4 w-4 text-indigo-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Response time</p>
                  <p className="text-[14px] font-semibold text-slate-900">Within 1 business day</p>
                </div>
              </div>
            </div>

            {/* Topics pill list */}
            <div className="mt-6 rounded-[20px] border border-indigo-200 bg-indigo-50 px-5 py-5">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-indigo-600">
                What you can ask about
              </p>
              <ul className="space-y-2.5">
                {topics.map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-[13px] font-medium text-indigo-800">
                    <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-indigo-500" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ── Right: Form card ── */}
          <div className="rounded-[28px] border border-[#e2e8f0] bg-white p-7 shadow-[0_24px_64px_rgba(15,23,42,0.08)] sm:p-9">
            <div className="mb-7">
              <h2 className="text-[22px] font-bold tracking-[-0.03em] text-slate-950">
                Send a message
              </h2>
              <p className="mt-1.5 text-[14px] text-slate-500">
                Fill in the details and we'll get right back to you.
              </p>
            </div>

            <form className="space-y-5">
              {/* Row 1 */}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                    Full name
                  </span>
                  <input
                    type="text"
                    placeholder="Your name"
                    className="w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-300 focus:bg-white"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                    Email
                  </span>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    className="w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-300 focus:bg-white"
                  />
                </label>
              </div>

              {/* Row 2 */}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                    Topic
                  </span>
                  <select className="w-full appearance-none rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none transition focus:border-indigo-300 focus:bg-white cursor-pointer">
                    <option>Support</option>
                    <option>Pricing</option>
                    <option>Partnership</option>
                    <option>Feedback</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                    Role or school
                  </span>
                  <input
                    type="text"
                    placeholder="Student, team, institution..."
                    className="w-full rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-300 focus:bg-white"
                  />
                </label>
              </div>

              {/* Message */}
              <label className="block">
                <span className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.07em] text-slate-400">
                  Message
                </span>
                <textarea
                  rows={6}
                  placeholder="Tell us what you need help with..."
                  className="w-full resize-none rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3 text-[14px] leading-6 text-slate-900 outline-none placeholder:text-slate-400 transition focus:border-indigo-300 focus:bg-white"
                />
              </label>

              {/* Footer */}
              <div className="flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] leading-5 text-slate-400 max-w-[260px]">
                  We'll reply to the email address you provide above.
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-indigo-600 px-6 py-3 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700 active:scale-[0.98]"
                >
                  Send message
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </button>
              </div>
            </form>
          </div>

        </div>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
