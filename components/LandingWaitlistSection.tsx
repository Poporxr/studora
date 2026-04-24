import Link from "next/link";
import { ArrowRight, Clock3, ListChecks, Users2, Gift } from "lucide-react";

const reasons = [
  {
    title: "Shape the first version",
    description:
      "Tell us which parts of student life feel most broken so the product solves real weekly problems first.",
    icon: ListChecks,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
  {
    title: "Get early access updates",
    description:
      "Students on the waitlist get the clearest view of what is shipping and when access starts to open up.",
    icon: Clock3,
    iconBg: "bg-cyan-50",
    iconColor: "text-cyan-600",
  },
  {
    title: "Show real campus demand",
    description:
      "Waitlist responses reveal which schools, levels, and study needs are strongest right now.",
    icon: Users2,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
] as const;

const signals = [
  "Your school or campus",
  "Your level or year",
  "Your biggest study workflow problem",
  "The feature you want most from Studora",
] as const;

const stats = [
  { value: "2.4K", label: "On waitlist" },
  { value: "38", label: "Schools" },
  { value: "6", label: "Countries" },
] as const;

export default function LandingWaitlistSection() {
  return (
    <section id="waitlist" className="mt-16 scroll-mt-28 sm:mt-24">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-12">

        {/* ── Left ── */}
        <div>
          {/* Eyebrow */}
          <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-indigo-600">
            <Gift className="h-3 w-3" strokeWidth={2} />
            Waitlist open
          </div>

          <h2 className="text-[2rem] font-bold leading-[1.1] tracking-[-0.04em] text-slate-950 sm:text-[2.5rem]">
            Join early.{" "}
            <span className="text-indigo-600">Help shape</span>
            <br className="hidden sm:block" /> what ships first.
          </h2>

          <p className="mt-4 max-w-[420px] text-[14px] leading-7 text-slate-500 sm:text-[15px]">
            Studora is still being sharpened. The waitlist lets us measure real
            student demand and build around the workflows students actually use
            every week.
          </p>

          {/* Reason cards */}
          <div className="mt-7 space-y-2.5">
            {reasons.map((reason) => {
              const Icon = reason.icon;
              return (
                <article
                  key={reason.title}
                  className="flex items-start gap-3.5 rounded-[20px] border border-[#e2e8f0] bg-white px-5 py-4 shadow-[0_6px_18px_rgba(15,23,42,0.04)] transition hover:border-indigo-100 hover:shadow-[0_8px_24px_rgba(79,70,229,0.07)]"
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${reason.iconBg}`}>
                    <Icon className={`h-[18px] w-[18px] ${reason.iconColor}`} strokeWidth={2.1} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
                      {reason.title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-[1.65] text-slate-500">
                      {reason.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* ── Right card ── */}
        <div className="overflow-hidden rounded-[28px] border border-indigo-200 shadow-[0_24px_64px_rgba(79,70,229,0.10)]">

          {/* Top — gradient header */}
          <div className="bg-[linear-gradient(160deg,#eef2ff_0%,#e8edff_100%)] px-7 py-7 border-b border-indigo-100">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-indigo-600">
              What we want to learn
            </p>
            <h3 className="text-[1.35rem] font-bold leading-[1.2] tracking-tight text-slate-950 sm:text-[1.55rem]">
              Strong interest is more useful than empty signups.
            </h3>
            <p className="mt-2.5 text-[13.5px] leading-[1.7] text-slate-500">
              The waitlist helps us prioritize what matters most instead of building in the dark.
            </p>

          </div>

          {/* Bottom — signals + CTAs */}
          <div className="bg-white px-7 py-7">
            <p className="mb-3.5 text-[11px] font-bold uppercase tracking-[0.09em] text-slate-400">
              We're tracking
            </p>

            <div className="space-y-2">
              {signals.map((signal, i) => (
                <div
                  key={signal}
                  className="flex items-center gap-3 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-4 py-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-600">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-[13.5px] font-medium text-slate-800">
                    {signal}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-[14px] bg-indigo-600 px-5 py-3 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
              >
                Tell us what you need
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center rounded-[14px] border border-[#e2e8f0] bg-white px-5 py-3 text-[14px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-slate-50"
              >
                See planned pricing
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}