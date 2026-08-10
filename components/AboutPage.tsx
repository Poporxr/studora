import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  FileText,
  Globe2,
  MessageCircle,
  School,
  Search,
  UploadCloud,
  UserRoundCheck,
} from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { getPrimaryCta, marketingConfig } from "@/lib/marketing-config";

const storyPoints = [
  "Students already share notes, handouts, and past questions, but the useful files often get buried in chats, folders, and old links.",
  "Studora turns those materials into a feed students can browse, discuss, save, preview, and download.",
  "Your school, department, level, and semester help shape what appears first, while the across-universities feed keeps useful Nigerian campus resources within reach.",
] as const;

const usageSteps = [
  {
    title: "Set up your academic profile",
    description:
      "Choose your faculty, department, level, and semester so the app can personalize your feed.",
    icon: School,
    tone: "bg-blue-50 text-blue-700",
  },
  {
    title: "Browse resources like posts",
    description:
      "Find lecture notes, past questions, handouts, lab guides, and course files in a familiar feed.",
    icon: Search,
    tone: "bg-violet-50 text-violet-700",
  },
  {
    title: "Save, discuss, and download",
    description:
      "Open comments, react, bookmark useful uploads, preview PDFs, and download what you need.",
    icon: Bookmark,
    tone: "bg-green-50 text-green-700",
  },
] as const;

const productAreas = [
  {
    title: "Resource feeds",
    description:
      "Separate views for your university and resources from other Nigerian universities.",
    icon: Globe2,
  },
  {
    title: "Uploader profiles",
    description:
      "Public profiles show uploads, saves, activity, badges, and contributor history.",
    icon: UserRoundCheck,
  },
  {
    title: "Resource posts",
    description:
      "Every material can become a post with context, comments, reactions, stats, and quick actions.",
    icon: MessageCircle,
  },
  {
    title: "Sage and study utilities",
    description:
      "Sage, GPA tracking, and planning support the work after discovery without splitting students across extra AI tools.",
    icon: FileText,
  },
] as const;

export default function AboutPage() {
  const primaryCta = getPrimaryCta();

  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-16">
          <div className="max-w-[680px]">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              About Studora
            </p>

            <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-normal text-[var(--student-text)] sm:text-[3.35rem] lg:text-[3.8rem]">
              A student resource network for Nigerian campuses.
            </h1>

            <p className="mt-5 max-w-[62ch] text-[15px] leading-8 text-[var(--student-text-muted)] sm:text-[16px]">
              Studora helps students discover academic resources, follow useful
              contributors, and study from materials shared across schools,
              departments, and universities.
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
                href={marketingConfig.toolsHref}
                className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white"
              >
                Explore tools
              </Link>
            </div>
          </div>

          <div className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              Why it exists
            </p>

            <div className="divide-y divide-[var(--student-border)]">
              {storyPoints.map((point, index) => (
                <div key={point} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--student-accent-soft)] text-[11px] font-medium text-[var(--student-accent)]">
                    0{index + 1}
                  </span>
                  <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                    {point}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="mb-7 max-w-[560px]">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              How students use it
            </p>
            <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
              From setup to the right material.
            </h2>
            <p className="text-[14px] leading-7 text-[var(--student-text-muted)]">
              The product flow follows how students already look for help:
              identify the course, find the material, check the discussion, then
              save or download what is useful.
            </p>
          </div>

          <div className="grid gap-2.5 md:grid-cols-3">
            {usageSteps.map((step) => {
              const Icon = step.icon;

              return (
                <article
                  key={step.title}
                  className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4"
                >
                  <div className={`mb-3.5 flex h-8 w-8 items-center justify-center rounded-[9px] ${step.tone}`}>
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <h3 className="mb-1.5 text-[13.5px] font-medium text-[var(--student-text)]">
                    {step.title}
                  </h3>
                  <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                    {step.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
            <div>
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                What Studora supports
              </p>
              <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
                Resources first, tools when they help.
              </h2>
              <p className="max-w-[48ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
                The main experience is academic resource discovery. Study tools
                are still part of the platform, but they support what happens
                after a student finds a note, PDF, handout, or past question.
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {productAreas.map((area) => {
                const Icon = area.icon;

                return (
                  <article
                    key={area.title}
                    className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4"
                  >
                    <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-[9px] bg-blue-50 text-blue-700">
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <h3 className="mb-1.5 text-[13.5px] font-medium text-[var(--student-text)]">
                      {area.title}
                    </h3>
                    <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                      {area.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mt-16 rounded-[14px] border border-[var(--student-border)] bg-white/80 p-5 text-center sm:mt-20 sm:p-7">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <UploadCloud className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
          <h2 className="mx-auto mt-4 max-w-[22ch] text-[1.55rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2rem]">
            The goal is simple: make useful school materials easier to find.
          </h2>
          <p className="mx-auto mt-3 max-w-[58ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
            Students should not have to rely on scattered links or disappearing
            chat messages to prepare for tests, assignments, labs, and exams.
            Studora gives those materials a clearer home.
          </p>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
