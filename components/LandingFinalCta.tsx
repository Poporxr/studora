import Link from "next/link";
import { ArrowRight, Bookmark, MessageCircle, School } from "lucide-react";

import { marketingConfig, getPrimaryCta } from "@/lib/marketing-config";

const highlights = [
  { label: "Resource feeds", icon: School },
  { label: "Public profiles", icon: MessageCircle },
  { label: "Saved materials", icon: Bookmark },
] as const;

export default function LandingFinalCta() {
  const primaryCta = getPrimaryCta();
  const highlightsToRender = marketingConfig.waitlistEnabled
    ? [
        { label: "Resource uploads", icon: School },
        { label: "University feeds", icon: MessageCircle },
        { label: "Access updates", icon: Bookmark },
      ]
    : highlights;

  return (
    <section className="mt-16 sm:mt-20">
      <div className="rounded-[14px] border border-[var(--student-border)] bg-white/80 px-5 py-7 text-center sm:px-7 sm:py-8">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
          {marketingConfig.waitlistEnabled ? "Join the waitlist" : "Ready to start"}
        </p>

        <h2 className="mx-auto max-w-[17ch] text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
          {marketingConfig.waitlistEnabled
            ? "Be early to the student resource network."
            : "Find useful materials, then study from them properly."}
        </h2>

        <p className="mx-auto mt-3 max-w-[42rem] text-[14px] leading-7 text-[var(--student-text-muted)]">
          {marketingConfig.waitlistEnabled
            ? "Join now so we know which schools and departments need resources first, then get notified when access starts rolling out."
            : "Start with resource discovery, keep useful uploads saved, join the discussion, and use built-in tools when it is time to revise."}
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href={primaryCta.href}
            className="inline-flex items-center justify-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
          >
            {primaryCta.label}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>

          <Link
            href="/#resources"
            className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white"
          >
            {marketingConfig.waitlistEnabled ? "See the product" : "Explore resources"}
          </Link>
        </div>

        <div className="mx-auto mt-5 flex max-w-[620px] flex-wrap items-center justify-center gap-2.5">
          {highlightsToRender.map((item) => {
            const Icon = item.icon;

            return (
              <span
                key={item.label}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--student-border)] bg-white/70 px-3 py-1.5 text-[12px] font-medium text-[var(--student-text-muted)]"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
                {item.label}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
