import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  FileQuestion,
  FileText,
  History,
  MessageSquareText,
  Sparkles,
} from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { getPrimaryCta, marketingConfig } from "@/lib/marketing-config";

const sageModes = [
  {
    title: "General study chat",
    description:
      "Ask Sage a direct academic question, continue a saved conversation, or work through a topic without attaching a document.",
    icon: MessageSquareText,
    tone: "bg-sky-50 text-sky-700",
  },
  {
    title: "Document mode",
    description:
      "Upload a PDF or use an existing resource document so Sage can summarize, explain, compare, and answer from the material.",
    icon: FileText,
    tone: "bg-violet-50 text-violet-700",
  },
  {
    title: "Post context",
    description:
      "Open Sage from a resource post and ask about the upload, course context, description, and study discussion around it.",
    icon: FileQuestion,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Saved and bookmarked context",
    description:
      "Use Sage with saved resources and bookmarks so revision can continue from materials you already marked as useful.",
    icon: Bookmark,
    tone: "bg-amber-50 text-amber-700",
  },
] as const;

const studyActions = [
  "Explain difficult lecture notes in simpler academic language",
  "Summarize PDFs, handouts, slides, and reading material",
  "Create practice questions from a resource or study topic",
  "Compare ideas across saved documents and posts",
  "Continue from Sage history instead of restarting every study session",
] as const;

const guardrails = [
  "Sage is built as study support, not a replacement for checking coursework yourself.",
  "Free and paid plans control Sage messages, document uploads, context access, and history retention.",
  "Uploaded documents and profile or post media remain subject to Studora moderation and safety policies.",
] as const;

export default function ToolsPage() {
  const primaryCta = getPrimaryCta();

  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-16">
          <div className="max-w-[700px]">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              Sage
            </p>
            <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-normal text-[var(--student-text)] sm:text-[3.35rem] lg:text-[3.8rem]">
              One study assistant for the materials you already use.
            </h1>
            <p className="mt-5 max-w-[62ch] text-[15px] leading-8 text-[var(--student-text-muted)] sm:text-[16px]">
              Sage is Studora&apos;s AI study assistant. It helps students work from
              notes, PDFs, posts, bookmarks, and saved resources without
              splitting academic work across unrelated apps.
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
                href="/pricing"
                className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white"
              >
                See Sage pricing
              </Link>
            </div>
          </div>

          <div className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
              </span>
              <div>
                <p className="text-[13.5px] font-medium text-[var(--student-text)]">
                  Built around academic context
                </p>
                <p className="text-[12px] text-[var(--student-text-muted)]">
                  Resources, posts, bookmarks, documents, and history.
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--student-border)]">
              {studyActions.map((item) => (
                <div key={item} className="flex items-start gap-2.5 py-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--student-accent)]" />
                  <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="mb-7 max-w-[620px]">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              Sage modes
            </p>
            <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
              Different entry points, one assistant.
            </h2>
            <p className="text-[14px] leading-7 text-[var(--student-text-muted)]">
              Students can start from a blank chat or bring Sage into the
              resource workflow when there is a specific document, post, or
              saved item to study from.
            </p>
          </div>

          <div className="grid gap-2.5 md:grid-cols-2">
            {sageModes.map((mode) => {
              const Icon = mode.icon;

              return (
                <article
                  key={mode.title}
                  className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4"
                >
                  <span
                    className={`mb-3 flex h-8 w-8 items-center justify-center rounded-[9px] ${mode.tone}`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <h3 className="mb-1.5 text-[13.5px] font-medium text-[var(--student-text)]">
                    {mode.title}
                  </h3>
                  <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                    {mode.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-14 sm:mt-20">
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              Saved study work
            </p>
            <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
              Sage history is part of the workflow.
            </h2>
            <p className="max-w-[48ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
              Useful explanations should be reusable. Sage sessions can stay
              connected to the resource or conversation that created them, so
              students can return during revision.
            </p>
          </div>

          <div className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-blue-50 text-blue-700">
                <History className="h-4 w-4" strokeWidth={2} />
              </span>
              <p className="text-[13.5px] font-medium text-[var(--student-text)]">
                What plans control
              </p>
            </div>
            <div className="grid gap-2">
              {guardrails.map((item) => (
                <div
                  key={item}
                  className="rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5 text-[12.5px] leading-6 text-[var(--student-text-muted)]"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-16 rounded-[14px] border border-[var(--student-border)] bg-white/80 px-5 py-7 text-center sm:mt-20 sm:px-7 sm:py-8">
          <h2 className="mx-auto max-w-[24ch] text-[1.55rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2rem]">
            Find the material first. Ask Sage when you are ready to study it.
          </h2>
          <p className="mx-auto mt-3 max-w-[58ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
            {marketingConfig.waitlistEnabled
              ? "Join the waitlist to help shape Sage access, study limits, and the resource workflows students need most."
              : "Open Studora, find the right resource, and use Sage when a summary, explanation, comparison, or practice pass would help."}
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
              href="/pricing"
              className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-white/86 px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-white"
            >
              Compare Sage plans
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
