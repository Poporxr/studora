import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";

import { startCheckout } from "@/app/billing/actions";
import { PlanTier } from "@/app/generated/prisma/client";
import Footer from "@/components/Footer";
import NavBar from "@/components/NavBar";
import PublicPageShell from "@/components/PublicPageShell";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { marketingConfig } from "@/lib/marketing-config";
import {
  getPublicSagePlans,
  type SagePlanDisplay,
} from "@/lib/student-billing-data";

const comparisonRows = [
  { label: "Sage daily messages", key: "dailyMessages" },
  { label: "Monthly Sage credits", key: "monthlyCredits" },
  { label: "Document uploads in Sage", key: "canUploadDocuments" },
  { label: "Post and bookmark context", key: "context" },
  { label: "Sage chat history", key: "chatRetentionDays" },
  { label: "Subscriber badge", key: "subscriptionBadge" },
] as const;

const platformIncludes = [
  "Course workspace and personalized resource feeds",
  "Posts, polls, quizzes, comments, saves, and profile activity",
  "GPA Calculator and Timetable Planner",
  "Resource previews, downloads, bookmarks, and reports",
] as const;

function formatPrice(plan: SagePlanDisplay) {
  return plan.priceFormatted.replace("NGN", "N").replace(/\s+/g, "");
}

function intervalLabel(interval: string) {
  switch (interval.toLowerCase()) {
    case "yearly":
      return "/year";
    case "termly":
      return "/term";
    case "one_time":
      return " one-time";
    default:
      return "/month";
  }
}

function shortPlanName(plan: SagePlanDisplay) {
  return plan.name.replace(/^Studora\s+/i, "");
}

function ctaLabel(plan: SagePlanDisplay) {
  return plan.tier === PlanTier.FREE
    ? "Start free"
    : `Choose ${shortPlanName(plan)}`;
}

function compareValue(
  plan: SagePlanDisplay,
  key: (typeof comparisonRows)[number]["key"],
) {
  switch (key) {
    case "dailyMessages":
      return `${plan.dailyMessages} / day`;
    case "monthlyCredits":
      return plan.monthlyCredits.toLocaleString("en-NG");
    case "canUploadDocuments":
      return plan.canUploadDocuments ? "Included" : "Not included";
    case "context":
      return plan.canAskAboutPosts || plan.canOpenBookmarks
        ? "Included"
        : "Not included";
    case "chatRetentionDays":
      return plan.chatRetentionDays === null
        ? "Long-term"
        : `${plan.chatRetentionDays} days`;
    case "subscriptionBadge":
      return plan.subscriptionBadge ? "Included" : "Not included";
  }
}

function visiblePlans(plans: SagePlanDisplay[]) {
  const monthlyPlans = plans.filter((plan) => plan.interval === "monthly");

  return monthlyPlans.length > 0 ? monthlyPlans : plans;
}

function PlanCta({
  plan,
  user,
  waitlistEnabled,
}: {
  plan: SagePlanDisplay;
  user: Awaited<ReturnType<typeof getCurrentDbUser>>;
  waitlistEnabled: boolean;
}) {
  const className = `inline-flex w-full items-center justify-center gap-2 rounded-[16px] px-5 py-3.5 text-[14px] font-semibold transition sm:w-auto ${
    plan.featured
      ? "bg-[var(--student-accent)] text-white hover:bg-[var(--student-accent-strong)]"
      : "border border-[var(--student-border)] bg-white text-[var(--student-text)] hover:border-[var(--student-border-strong)]"
  }`;

  if (waitlistEnabled) {
    return (
      <Link href={marketingConfig.waitlistHref} className={className}>
        Join waitlist
        <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
      </Link>
    );
  }

  if (user && plan.tier !== PlanTier.FREE) {
    return (
      <form action={startCheckout.bind(null, plan.slug)}>
        <button type="submit" className={className}>
          {ctaLabel(plan)}
          <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </form>
    );
  }

  return (
    <Link href={user ? "/student/home" : "/signup"} className={className}>
      {user ? "Go home" : ctaLabel(plan)}
      <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
    </Link>
  );
}

export default async function PricingPage() {
  const waitlistEnabled = marketingConfig.waitlistEnabled;
  const [user, allPlans] = await Promise.all([
    waitlistEnabled ? Promise.resolve(null) : getCurrentDbUser(),
    getPublicSagePlans(),
  ]);
  const plans = visiblePlans(allPlans);

  return (
    <PublicPageShell className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.08),transparent_24%),radial-gradient(circle_at_85%_12%,rgba(6,182,212,0.08),transparent_20%),linear-gradient(180deg,#f8fafc_0%,#f4f7fb_100%)]">
      <NavBar />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <section className="mx-auto max-w-[760px] text-center">
          <p className="inline-flex items-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
            {waitlistEnabled ? "Waitlist + Sage Pricing" : "Sage Pricing"}
          </p>
          <h1 className="mt-4 text-[2.2rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[3rem]">
            {waitlistEnabled
              ? "Planned Sage access while early student interest is building."
              : "Simple Sage plans for deeper study support."}
          </h1>
          <p className="mt-4 text-[15px] leading-7 text-[var(--student-text-muted)] sm:text-[16px]">
            The core academic network stays available; paid plans expand Sage
            messages, document context, saved study history, and subscriber
            benefits. These plans are loaded from Studora billing data.
          </p>
        </section>

        <section className="mt-10 grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.slug}
              className={`rounded-[24px] border px-5 py-6 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:px-6 sm:py-7 ${
                plan.featured
                  ? "border-[var(--student-accent-border)] bg-[linear-gradient(180deg,rgba(99,102,241,0.12)_0%,rgba(255,255,255,0.95)_34%)]"
                  : "border-[var(--student-border)] bg-white/88"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
                    {shortPlanName(plan)}
                  </p>
                  <div className="mt-3 flex items-end gap-1">
                    <span className="text-[2.4rem] font-semibold tracking-[-0.06em] text-[var(--student-text)] sm:text-[2.8rem]">
                      {formatPrice(plan)}
                    </span>
                    <span className="pb-1 text-[13px] text-[var(--student-text-muted)]">
                      {intervalLabel(plan.interval)}
                    </span>
                  </div>
                </div>

                {plan.featured ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--student-accent-border)] bg-white/88 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
                    Popular
                  </span>
                ) : null}
              </div>

              <p className="mt-4 text-[14px] leading-7 text-[var(--student-text-muted)]">
                {plan.description}
              </p>

              <div className="mt-6">
                <PlanCta
                  plan={plan}
                  user={user}
                  waitlistEnabled={waitlistEnabled}
                />
              </div>

              <div className="mt-6 space-y-3 border-t border-[var(--student-border)] pt-5">
                {[
                  `${plan.dailyMessages} Sage messages per day`,
                  plan.chatRetentionDays === null
                    ? "Long-term Sage chat history"
                    : `${plan.chatRetentionDays}-day Sage chat history`,
                  ...plan.features,
                ].map((feature) => (
                  <div
                    key={feature}
                    className="flex items-start gap-3 text-[14px] text-[var(--student-text-muted)]"
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                    </span>
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section className="mt-10 rounded-[24px] border border-[var(--student-border)] bg-white/86 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:p-6">
          <div className="max-w-[620px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Compare Sage Plans
            </p>
            <h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
              See what changes when you upgrade.
            </h2>
          </div>

          <div className="mt-6 overflow-x-auto rounded-[18px] border border-[var(--student-border)]">
            <div className="min-w-[620px]">
              <div
                className="grid bg-[var(--student-surface)] px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--student-text-muted)] sm:px-5"
                style={{
                  gridTemplateColumns: `minmax(0,1.2fr) repeat(${plans.length}, minmax(104px, 0.5fr))`,
                }}
              >
                <span>Feature</span>
                {plans.map((plan) => (
                  <span key={plan.slug} className="text-center">
                    {shortPlanName(plan)}
                  </span>
                ))}
              </div>

              {comparisonRows.map((row, index) => (
                <div
                  key={row.label}
                  className={`grid px-4 py-4 text-[14px] sm:px-5 ${
                    index !== comparisonRows.length - 1
                      ? "border-t border-[var(--student-border)]"
                      : ""
                  }`}
                  style={{
                    gridTemplateColumns: `minmax(0,1.2fr) repeat(${plans.length}, minmax(104px, 0.5fr))`,
                  }}
                >
                  <span className="pr-3 text-[var(--student-text)]">
                    {row.label}
                  </span>
                  {plans.map((plan) => (
                    <span
                      key={plan.slug}
                      className={`text-center ${
                        plan.featured
                          ? "font-medium text-[var(--student-accent)]"
                          : "text-[var(--student-text-muted)]"
                      }`}
                    >
                      {compareValue(plan, row.key)}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-10 rounded-[24px] border border-[var(--student-border)] bg-white/86 p-5 shadow-[0_16px_36px_rgba(15,23,42,0.05)] sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
            Included for students
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {platformIncludes.map((item) => (
              <div
                key={item}
                className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3"
              >
                <p className="text-[13px] font-semibold text-[var(--student-text)]">
                  {item}
                </p>
                <p className="mt-1 text-[12.5px] text-[var(--student-text-muted)]">
                  Available across active Studora plans.
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,rgba(99,102,241,0.1)_0%,rgba(255,255,255,0.9)_100%)] px-5 py-7 sm:px-7 sm:py-8">
          <div className="max-w-[760px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
              Keep It Flexible
            </p>
            <h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
              Start free and upgrade only when Sage helps enough.
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
              Use the free plan for core access, then move up when you need
              more Sage messages, document analysis, post context, bookmark
              context, and longer study history.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={waitlistEnabled ? marketingConfig.waitlistHref : "/signup"}
              className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
            >
              {waitlistEnabled ? "Join waitlist" : "Start free"}
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Link>
            <Link
              href={marketingConfig.toolsHref}
              className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-white/88 px-5 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-white"
            >
              Explore Sage
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </PublicPageShell>
  );
}
