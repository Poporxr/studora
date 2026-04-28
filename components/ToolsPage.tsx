import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { platformFeatures, tools, workflow } from "@/components/tools-page-data";
import { getPrimaryCta, marketingConfig } from "@/lib/marketing-config";

export default function ToolsPage() {
  const primaryCta = getPrimaryCta();
  const waitlistEnabled = marketingConfig.waitlistEnabled;
  const eyebrow = waitlistEnabled ? "Product Preview" : "Study Tools";
  const heading = waitlistEnabled
    ? "The tools Studora is being built to launch with."
    : "Study tools built for the full student workflow.";
  const intro = waitlistEnabled
    ? "This page is a clearer preview of the study toolkit students will get when Studora goes live. It covers what each tool is for, how students would use it, and the supporting features around history, saved sessions, and proper tracking."
    : "Studora brings core academic tools into one place so students can study, plan, save useful sessions, and track progress without jumping across disconnected apps.";
  const secondaryHref = waitlistEnabled ? "/contact" : "/signup";
  const secondaryLabel = waitlistEnabled ? "Contact us" : "Get started";
  const lineupEyebrow = waitlistEnabled ? "Tool Lineup" : "Tool Suite";
  const lineupHeading = waitlistEnabled
    ? "What each tool will help students do."
    : "What students can do inside Studora.";
  const supportEyebrow = waitlistEnabled ? "Beyond The Tool" : "Built-In Support";
  const supportHeading = waitlistEnabled
    ? "The support layer matters too."
    : "The tools are backed by reusable study workflows.";
  const supportCopy = waitlistEnabled
    ? "Studora is not meant to be a pile of disconnected generators. The point is to make the output reusable, traceable, and easier to build on across a full semester."
    : "Studora is designed so the work students do inside each tool can stay useful later through history, saved sessions, and stronger progress visibility.";
  const workflowEyebrow = waitlistEnabled ? "Student Flow" : "How It Works";
  const workflowHeading = waitlistEnabled
    ? "How the toolkit is meant to work together."
    : "How students can move through the toolkit.";

  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
          <div className="max-w-[620px]">
            <p className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              {eyebrow}
            </p>
            <h1 className="mt-4 max-w-[12ch] text-[2.2rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[3rem]">
              {heading}
            </h1>
            <p className="mt-4 max-w-[54ch] text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
              {intro}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href={primaryCta.href}
                className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
              >
                {primaryCta.label}
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
              </Link>
              <Link
                href={secondaryHref}
                className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/88 px-5 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-white"
              >
                {secondaryLabel}
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {tools.map((tool) => {
              const Icon = tool.icon;

              return (
                <article
                  key={tool.name}
                  className="rounded-[22px] border border-[var(--student-border)] bg-white/88 p-5 shadow-[0_14px_32px_rgba(15,23,42,0.05)]"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${tool.tone}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2.1} />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                        {tool.eyebrow}
                      </p>
                      <h2 className="mt-1 text-[17px] font-semibold text-[var(--student-text)]">
                        {tool.name}
                      </h2>
                    </div>
                  </div>
                  <p className="mt-4 text-[14px] leading-7 text-[var(--student-text-muted)]">
                    {tool.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="max-w-[720px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              {lineupEyebrow}
            </p>
            <h2 className="mt-3 text-[1.9rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.4rem]">
              {lineupHeading}
            </h2>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {tools.map((tool) => {
              const Icon = tool.icon;

              return (
                <article
                  id={tool.id}
                  key={tool.id}
                  className="rounded-[26px] border border-[var(--student-border)] bg-white/90 p-6 shadow-[0_16px_36px_rgba(15,23,42,0.05)] scroll-mt-28"
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] ${tool.tone}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2.1} />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                        {tool.eyebrow}
                      </p>
                      <h3 className="mt-1 text-[1.25rem] font-semibold tracking-tight text-[var(--student-text)]">
                        {tool.name}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-5 text-[14px] leading-7 text-[var(--student-text-muted)]">
                    {tool.description}
                  </p>

                  <div className="mt-5 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface-muted)] px-4 py-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-text-soft)]">
                      How Students Would Use It
                    </p>
                    <p className="mt-2 text-[14px] leading-7 text-[var(--student-text-muted)]">
                      {tool.howToUse}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3">
                    {tool.features.map((feature) => (
                      <div
                        key={feature}
                        className="flex items-start gap-3 text-[14px] text-[var(--student-text-muted)]"
                      >
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                          <ArrowRight className="h-3 w-3" strokeWidth={2.6} />
                        </span>
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-16 rounded-[28px] border border-[var(--student-border)] bg-white/88 p-6 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:mt-20 sm:p-7">
          <div className="max-w-[720px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              {supportEyebrow}
            </p>
            <h2 className="mt-3 text-[1.85rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.3rem]">
              {supportHeading}
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
              {supportCopy}
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {platformFeatures.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                    <Icon className="h-5 w-5" strokeWidth={2.1} />
                  </span>
                  <h3 className="mt-4 text-[16px] font-semibold text-[var(--student-text)]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-7 text-[var(--student-text-muted)]">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="max-w-[700px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              {workflowEyebrow}
            </p>
            <h2 className="mt-3 text-[1.85rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.3rem]">
              {workflowHeading}
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {workflow.map((item) => (
              <article
                key={item.step}
                className="rounded-[22px] border border-[var(--student-border)] bg-white/88 p-5 shadow-[0_14px_32px_rgba(15,23,42,0.04)]"
              >
                <span className="inline-flex rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  Step {item.step}
                </span>
                <h3 className="mt-4 text-[16px] font-semibold text-[var(--student-text)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[14px] leading-7 text-[var(--student-text-muted)]">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-[28px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,rgba(99,102,241,0.1)_0%,rgba(255,255,255,0.92)_100%)] px-6 py-8 sm:mt-20 sm:px-7 sm:py-9">
          <div className="max-w-[760px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Next Step
            </p>
            <h2 className="mt-3 text-[1.85rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.3rem]">
              {marketingConfig.waitlistEnabled
                ? "Join the waitlist if this toolkit matches what students need."
                : "Start with the tools that fit your study flow."}
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
              {marketingConfig.waitlistEnabled
                ? "The strongest signal right now is real interest. If the mix of study tools, saved sessions, history, and tracking feels useful, join the waitlist and tell us what should ship first."
                : "Studora is being built to keep the full student workflow in one place instead of spreading it across separate apps and scattered notes."}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={primaryCta.href}
              className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
            >
              {primaryCta.label}
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/88 px-5 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-white"
            >
              Tell us what tool matters most
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
