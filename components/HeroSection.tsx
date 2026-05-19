import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";

import { getPrimaryCta, marketingConfig } from "@/lib/marketing-config";

function HeroImage() {
  return (
    <div className="relative">
      <div className="hidden lg:block [perspective:1800px]">
        <div className="relative mx-auto max-w-[840px] [transform:rotateY(-14deg)_rotateX(5deg)_rotateZ(-1deg)]">
          <div className="relative overflow-hidden rounded-[18px] border border-[var(--student-border)] bg-white/84 p-2">
            <Image
              src="/hero/ChatGPT Image Apr 22, 2026, 11_58_47 AM.png"
              alt="Studora dashboard preview"
              width={1536}
              height={1024}
              priority
              className="h-auto w-full rounded-[12px] object-cover object-top"
              sizes="(max-width: 1280px) 50vw, 680px"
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
    <section className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-16 xl:gap-20">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-accent-border)] bg-white/84 px-3 py-1.5 text-[11px] font-medium text-[var(--student-accent)]">
          <Newspaper className="h-3.5 w-3.5" strokeWidth={2} />
          {marketingConfig.waitlistEnabled
            ? "Early access for the student resource feed"
            : "The student resource network"}
        </div>

        <h1 className="mt-5 text-[2rem] font-semibold leading-[1.02] tracking-normal text-[var(--student-text)] sm:text-[1.5rem] lg:text-[2rem] xl:text-[3rem]">
          {marketingConfig.waitlistEnabled ? (
            <>
              One student hub for
              <br />
              <span className="text-[var(--student-accent)]">
                resources, posts, and profiles.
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

        <p className="mt-5 max-w-[62ch] text-[15px] leading-8 text-[var(--student-text-muted)] sm:text-[16px] lg:text-[17px]">
          {marketingConfig.waitlistEnabled
            ? "Studora helps Nigerian students discover course resources, past questions, lecture notes, and useful uploads through a social feed built around schools, departments, comments, reactions, saves, downloads, and public profiles."
            : "Studora is the Nigerian student network where you discover past questions, lecture notes, and course resources, shared by students from your school, department, and other universities."}
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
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
      </div>

      <HeroImage />
    </section>
  );
}
