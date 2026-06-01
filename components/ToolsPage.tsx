import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { platformFeatures, tools, workflow } from "@/components/tools-page-data";
import { getPrimaryCta, marketingConfig } from "@/lib/marketing-config";

const toolGroups = [
  "Use them after finding a note, PDF, handout, or past question",
  "Save useful sessions so revision work does not disappear",
  "Keep tools connected to the broader resource workflow",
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
              Study tools
            </p>
            <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-normal text-[var(--student-text)] sm:text-[3.35rem] lg:text-[3.8rem]">
              Tools for what happens after you find a resource.
            </h1>
            <p className="mt-5 max-w-[62ch] text-[15px] leading-8 text-[var(--student-text-muted)] sm:text-[16px]">
              Studora is resource-first. The tools support the next step:
              solving past questions, summarizing notes, chatting with PDFs,
              practicing with quizzes, building flashcards, tracking GPA, and
              planning study time.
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
                Explore resources
              </Link>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {tools.slice(0, 6).map((tool) => {
              const Icon = tool.icon;

              return (
                <Link
                  key={tool.id}
                  href={`#${tool.id}`}
                  className="flex items-center gap-2.5 rounded-[12px] border border-[var(--student-border)] bg-white/80 px-3 py-2.5 transition hover:bg-white"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${tool.tone}`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium leading-tight text-[var(--student-text)]">
                      {tool.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--student-text-muted)]">
                      {tool.eyebrow}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
            <div>
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                Role inside Studora
              </p>
              <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
                The toolkit is attached to the resource workflow.
              </h2>
              <p className="max-w-[48ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
                Students should not have to copy materials across disconnected
                apps. Studora keeps discovery, saving, previewing, and study
                support in one connected academic space.
              </p>
            </div>

            <div className="overflow-hidden rounded-[14px] border border-[var(--student-border)] bg-white/80 divide-y divide-[var(--student-border)]">
              {toolGroups.map((item, index) => (
                <div key={item} className="flex gap-3 p-4">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--student-accent-soft)] text-[11px] font-medium text-[var(--student-accent)]">
                    0{index + 1}
                  </span>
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
              Tool lineup
            </p>
            <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
              Study support for common academic tasks.
            </h2>
            <p className="text-[14px] leading-7 text-[var(--student-text-muted)]">
              Each tool has a narrow job: help students turn resources into
              answers, summaries, practice, plans, or better academic decisions.
            </p>
          </div>

          <div className="grid gap-2.5 lg:grid-cols-2">
            {tools.map((tool) => {
              const Icon = tool.icon;

              return (
                <article
                  id={tool.id}
                  key={tool.id}
                  className="scroll-mt-28 rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${tool.tone}`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                        {tool.eyebrow}
                      </p>
                      <h3 className="mt-1 text-[14px] font-medium text-[var(--student-text)]">
                        {tool.name}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-3 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                    {tool.description}
                  </p>

                  <div className="mt-3 rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2.5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
                      How students use it
                    </p>
                    <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
                      {tool.howToUse}
                    </p>
                  </div>

                  <div className="mt-3 grid gap-2">
                    {tool.features.map((feature) => (
                      <div
                        key={feature}
                        className="flex items-start gap-2.5 text-[12px] leading-5 text-[var(--student-text-muted)]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--student-accent)]" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-14">
            <div>
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
                Built-in support
              </p>
              <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
                Useful study work should stay reusable.
              </h2>
              <p className="max-w-[46ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
                The point is not to generate output once and lose it. History,
                saved sessions, and activity tracking help students return to
                what they already worked on.
              </p>
            </div>

            <div className="grid gap-2.5 md:grid-cols-3">
              {platformFeatures.map((feature) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4"
                  >
                    <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-[9px] bg-blue-50 text-blue-700">
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <h3 className="mb-1.5 text-[13.5px] font-medium text-[var(--student-text)]">
                      {feature.title}
                    </h3>
                    <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="mb-7 max-w-[560px]">
            <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
              Student flow
            </p>
            <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
              From resource discovery to revision.
            </h2>
          </div>

          <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            {workflow.map((item) => (
              <article
                key={item.step}
                className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4"
              >
                <span className="inline-flex rounded-[8px] bg-[var(--student-accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--student-accent)]">
                  Step {item.step}
                </span>
                <h3 className="mt-3 text-[13.5px] font-medium text-[var(--student-text)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-[14px] border border-[var(--student-border)] bg-white/80 px-5 py-7 text-center sm:mt-20 sm:px-7 sm:py-8">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
            <Search className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
          <h2 className="mx-auto mt-4 max-w-[22ch] text-[1.55rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2rem]">
            Find the material first. Use the right tool next.
          </h2>
          <p className="mx-auto mt-3 max-w-[58ch] text-[14px] leading-7 text-[var(--student-text-muted)]">
            {marketingConfig.waitlistEnabled
              ? "Join the waitlist to help shape which resources and study tools should ship first."
              : "Start from the resource network, then use tools that make revision, planning, and practice easier."}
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
              Explore resources
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
