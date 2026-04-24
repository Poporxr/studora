import Image from "next/image";
import Link from "next/link";
import { ArrowRight, SquareChartGantt } from "lucide-react";

import { marketingConfig, getPrimaryCta } from "@/lib/marketing-config";

function HeroImage() {
  return (
    <div className="relative">
      <div className="absolute -left-12 top-16 hidden h-32 w-32 rounded-full bg-[var(--student-accent)]/10 blur-3xl lg:block" />
      <div className="absolute -right-10 bottom-8 hidden h-28 w-28 rounded-full bg-cyan-500/10 blur-3xl lg:block" />

      <div className="hidden lg:block [perspective:1800px]">
        <div className="relative mx-auto max-w-[860px] [transform:rotateY(-17deg)_rotateX(7deg)_rotateZ(-1.6deg)] transition-transform duration-500">
          <div className="absolute inset-[-2%] rounded-[34px] bg-[linear-gradient(135deg,rgba(79,70,229,0.22),rgba(6,182,212,0.08))] blur-2xl" />
          <div className="relative overflow-hidden rounded-[32px] border border-[rgba(148,163,184,0.24)] bg-white/84 p-3 shadow-[0_34px_80px_rgba(15,23,42,0.16)] backdrop-blur-sm">
            <Image
              src="/hero/ChatGPT Image Apr 22, 2026, 11_58_47 AM.png"
              alt="Studora dashboard preview"
              width={1536}
              height={1024}
              priority
              className="h-auto w-full rounded-[24px] object-cover object-top"
              sizes="(max-width: 1280px) 50vw, 760px"
            />
          </div>
        </div>
      </div>

    </div>
  );
}

export default function HeroSection() {
  const primaryCta = getPrimaryCta();

  return (
    <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
      <div className="max-w-xl">
        <div className="inline-flex items-center gap-2 rounded-[999px] border border-[var(--student-accent-border)] bg-white/84 px-4 py-2 text-[12px] font-semibold text-[var(--student-accent)] backdrop-blur-sm">
          <SquareChartGantt className="h-3.5 w-3.5" strokeWidth={2.2} />
          {marketingConfig.waitlistEnabled
            ? "Early access waitlist now open"
            : "Your smarter student workspace"}
        </div>

        <h1 className="mt-5 text-[2rem] font-semibold leading-[1.02] tracking-[-0.055em] text-[var(--student-text)] sm:text-[3rem] lg:text-[3rem]">
          {marketingConfig.waitlistEnabled ? (
            <>
              One student hub for
              <br />
              <span className="text-[var(--student-accent)]">
                courses, tools, and updates.
              </span>
            </>
          ) : (
            <>
              Study smarter.
              <br />
              Stay organized.
              <br />
              <span className="text-[var(--student-accent)]">
                Move faster with Studora.
              </span>
            </>
          )}
        </h1>

        <p className="mt-5 max-w-lg text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
          {marketingConfig.waitlistEnabled
            ? "Studora is being built to help students access course resources, past questions, AI study tools, timetables, and important updates from one clean workspace. Join the waitlist to get early access and help shape what comes first."
            : "Studora brings your courses, resources, AI study tools, schedules, and academic updates into one calm workspace built to help you stay focused and in control."}
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href={primaryCta.href}
            className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-6 py-3.5 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
          >
            {primaryCta.label}
            <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.2} />
          </Link>
          <Link
            href={marketingConfig.toolsHref}
            className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/86 px-6 py-3.5 text-[14px] font-semibold text-[var(--student-text)] backdrop-blur-sm transition hover:border-[var(--student-border-strong)] hover:bg-white"
          >
            {marketingConfig.waitlistEnabled ? "See the product" : "Explore tools"}
          </Link>
        </div>
      </div>

      <HeroImage />
    </section>
  );
}
