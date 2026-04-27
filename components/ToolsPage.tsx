import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  CalendarDays,
  Calculator,
  ClipboardCheck,
  ClipboardPen,
  History,
  LineChart,
  MessageSquareText,
  Save,
  Sparkles,
} from "lucide-react";

import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { getPrimaryCta, marketingConfig } from "@/lib/marketing-config";

const tools = [
  {
    id: "past-questions-solver",
    name: "Past Questions Solver",
    eyebrow: "Exam Prep",
    icon: ClipboardCheck,
    tone:
      "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
    description:
      "Work through past questions with clearer answers, explanations, and exam-ready structure from text, PDFs, or images.",
    howToUse:
      "Paste a question or upload a past-question file, choose the answer style you need, then review the solved output for revision.",
    features: [
      "Text, PDF, and image-style input flow",
      "Objective and theory answer support",
      "Structured explanations for faster exam revision",
    ],
  },
  {
    id: "assignment-analyzer",
    name: "Assignment Analyzer",
    eyebrow: "Writing",
    icon: ClipboardPen,
    tone:
      "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
    description:
      "Break down assignment prompts into clearer requirements, structure, arguments, and next writing steps.",
    howToUse:
      "Paste the assignment brief, choose the tone and point of view, then use the generated outline to plan a stronger draft.",
    features: [
      "Prompt breakdown and task clarification",
      "Essay or report structure planning",
      "Opening, body, conclusion, and research direction support",
    ],
  },
  {
    id: "ai-note-summarizer",
    name: "AI Note Summarizer",
    eyebrow: "AI Study",
    icon: Sparkles,
    tone:
      "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100",
    description:
      "Turn class notes, pasted text, or PDFs into cleaner revision points without losing the important ideas.",
    howToUse:
      "Paste your lecture notes or upload a document, generate a summary, then revisit your summary history when you need a faster revision pass.",
    features: [
      "Text and PDF input modes",
      "Summary history for reopening past outputs",
      "Saved summaries for structured revision reuse",
    ],
  },
  {
    id: "quiz-generator",
    name: "Quiz Generator",
    eyebrow: "AI Study",
    icon: ClipboardCheck,
    tone:
      "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
    description:
      "Generate practice questions from notes or PDFs, then keep the best sessions for later review.",
    howToUse:
      "Choose the source material, generate questions, save useful sessions, and return to weak areas by reviewing missed questions later.",
    features: [
      "Configurable practice quiz generation",
      "Saved sessions with revisit flow",
      "Better tracking of repeated quiz practice over time",
    ],
  },
  {
    id: "flashcard-generator",
    name: "Flashcard Generator",
    eyebrow: "Study",
    icon: BookOpenText,
    tone:
      "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    description:
      "Convert raw notes into quick recall cards so revision becomes active instead of just rereading.",
    howToUse:
      "Drop in focused notes, generate cards, then cycle through the output for short review sessions between classes or before tests.",
    features: [
      "Fast note-to-card conversion",
      "Study-ready card structure for memory practice",
      "Natural fit with summaries and quiz prep",
    ],
  },
  {
    id: "pdf-chat",
    name: "PDF Chat",
    eyebrow: "AI Study",
    icon: MessageSquareText,
    tone:
      "bg-sky-50 text-sky-700 ring-1 ring-sky-100",
    description:
      "Ask focused questions about course handouts, lecture slides, and reading materials instead of scanning page by page.",
    howToUse:
      "Upload a document, ask specific questions, save the useful chats, and return to saved sessions when you need context again.",
    features: [
      "Question-driven document exploration",
      "Saved chat sessions with reopenable details",
      "Cleaner follow-up study from long PDFs",
    ],
  },
  {
    id: "gpa-calculator",
    name: "GPA Calculator",
    eyebrow: "Academic",
    icon: Calculator,
    tone:
      "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
    description:
      "Calculate GPA instantly, test course outcomes before results land, and keep a cleaner view of academic progress.",
    howToUse:
      "Add your courses, units, and grades, then adjust values to see how your semester average moves before final submission.",
    features: [
      "Instant semester GPA calculation",
      "Grade-by-grade what-if planning",
      "Progress views that make academic standing easier to track",
    ],
  },
  {
    id: "timetable-planner",
    name: "Timetable Planner",
    eyebrow: "Planner",
    icon: CalendarDays,
    tone:
      "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100",
    description:
      "Keep classes, study blocks, and personal routines in one organized weekly view that still feels light to use.",
    howToUse:
      "Build your weekly schedule, edit activity blocks, save the timetable, and keep your study routine visible across the week.",
    features: [
      "Class and study block planning",
      "Saved timetable state for ongoing use",
      "A clearer weekly structure for consistent study habits",
    ],
  },
] as const;

const platformFeatures = [
  {
    title: "History that stays useful",
    description:
      "Summaries, quiz sessions, and other generated work are designed to stay reopenable instead of disappearing after one use.",
    icon: History,
  },
  {
    title: "Saved sessions that support revision",
    description:
      "Students can keep the outputs that matter, revisit them later, and build stronger study continuity across the semester.",
    icon: Save,
  },
  {
    title: "Progress and activity tracking",
    description:
      "The product direction includes clearer tracking for quiz performance, resource usage, study activity, and academic momentum.",
    icon: LineChart,
  },
] as const;

const workflow = [
  {
    step: "01",
    title: "Bring in your study material",
    description:
      "Start with past questions, assignment briefs, notes, PDFs, course resources, or the classes you are managing this semester.",
  },
  {
    step: "02",
    title: "Use the right tool for the task",
    description:
      "Solve exam questions, analyze assignments, summarize notes, quiz yourself, generate flashcards, question a document, calculate GPA, or plan your week.",
  },
  {
    step: "03",
    title: "Save what matters",
    description:
      "Keep the useful sessions, reopen history, and avoid starting from scratch every time you study.",
  },
  {
    step: "04",
    title: "Track your momentum",
    description:
      "Use saved sessions, quiz performance, and study activity to see where you are improving and where you need another pass.",
  },
] as const;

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
