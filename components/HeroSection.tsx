import Image from "next/image";
import Link from "next/link";
import { ArrowRight, SquareChartGantt } from "lucide-react";

import { landingStats } from "@/components/landing-page-data";

function HeroStats() {
  return (
    <div className="mt-7 grid gap-2.5 sm:grid-cols-3">
      {landingStats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-[18px] border border-[var(--student-border)] bg-white/82 px-4 py-3 backdrop-blur-sm"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-text-soft)]">
            {stat.label}
          </p>
          <p className="mt-1 text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}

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

      <div className="lg:hidden">
        <div className="overflow-hidden rounded-[26px] border border-[var(--student-border)] bg-white/84 p-2 shadow-[0_20px_50px_rgba(15,23,42,0.10)] backdrop-blur-sm">
          <Image
            src="/hero/ChatGPT Image Apr 22, 2026, 11_58_47 AM.png"
            alt="Studora dashboard preview"
            width={1536}
            height={1024}
            priority
            className="h-auto w-full rounded-[20px] object-cover object-left-top"
            sizes="100vw"
          />
        </div>
      </div>
    </div>
  );
}

export default function HeroSection() {
  return (
    <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
      <div className="max-w-xl">
        <div className="inline-flex items-center gap-2 rounded-[999px] border border-[var(--student-accent-border)] bg-white/84 px-4 py-2 text-[12px] font-semibold text-[var(--student-accent)] backdrop-blur-sm">
          <SquareChartGantt className="h-3.5 w-3.5" strokeWidth={2.2} />
          Smart study operating system for students
        </div>

        <h1 className="mt-5 text-[2.55rem] font-semibold leading-[1.02] tracking-[-0.055em] text-[var(--student-text)] sm:text-[3.45rem] lg:text-[4.4rem]">
          Study clearly.
          <br />
          Plan faster.
          <br />
          <span className="text-[var(--student-accent)]">Stay ahead with Studora.</span>
        </h1>

        <p className="mt-5 max-w-lg text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
          A premium student workspace for managing courses, using AI tools,
          organizing resources, and keeping your week under control without
          the usual clutter.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-6 py-3.5 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
          >
            Get started free
            <ArrowRight className="h-4.5 w-4.5" strokeWidth={2.2} />
          </Link>
          <Link
            href="/tools"
            className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/86 px-6 py-3.5 text-[14px] font-semibold text-[var(--student-text)] backdrop-blur-sm transition hover:border-[var(--student-border-strong)] hover:bg-white"
          >
            Explore tools
          </Link>
        </div>

        <HeroStats />
      </div>

      <HeroImage />
    </section>
  );
}
