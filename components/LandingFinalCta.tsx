import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { marketingConfig, getPrimaryCta } from "@/lib/marketing-config";

const highlights = [
  "Organized course pages",
  "Built-in AI study tools",
  "Free to start",
] as const;

export default function LandingFinalCta() {
  const primaryCta = getPrimaryCta();
  const highlightsToRender = marketingConfig.waitlistEnabled
    ? ["Early student demand", "Feature feedback", "Access updates"]
    : highlights;

  return (
    <section className="mt-16 sm:mt-20">
      <div className="rounded-[22px] border border-[var(--student-border)] bg-[linear-gradient(180deg,rgba(255,255,255,0.9)_0%,rgba(244,247,251,0.92)_100%)] px-5 py-8 text-center shadow-[0_14px_32px_rgba(15,23,42,0.05)] sm:px-8 sm:py-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
          {marketingConfig.waitlistEnabled ? "Join The Waitlist" : "Ready To Start"}
        </p>

        <h2 className="mx-auto mt-3 max-w-[17ch] text-[1.9rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.4rem]">
          {marketingConfig.waitlistEnabled
            ? "Be early while the product is still taking shape."
            : "Study with more structure."}
        </h2>

        <p className="mx-auto mt-3 max-w-[42rem] text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
          {marketingConfig.waitlistEnabled
            ? "Join now to signal interest, help us understand what students need most, and hear when early access starts to roll out."
            : "Start with the essentials, keep your resources in one place, and use the tools that actually support your weekly study routine."}
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href={primaryCta.href}
            className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
          >
            {primaryCta.label}
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          </Link>

          <Link
            href={marketingConfig.toolsHref}
            className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/86 px-5 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-white"
          >
            {marketingConfig.waitlistEnabled ? "See the product" : "Explore tools"}
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {highlightsToRender.map((item) => (
            <span
              key={item}
              className="rounded-full border border-[var(--student-border)] bg-white/76 px-3 py-1.5 text-[12px] text-[var(--student-text-muted)]"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
