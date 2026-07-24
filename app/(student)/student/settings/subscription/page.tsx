import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  FileText,
  HelpCircle,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";

import {
  PaymentStatus,
  PlanTier,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import { startCheckout } from "@/app/billing/actions";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const revalidate = 0;

type ToolLimitDef = {
  generationsPerDay?: number;
  maxInputChars?: number;
  maxQuestions?: number;
};

type PlanLimits = Record<string, ToolLimitDef>;

const DEFAULT_PLANS = [
  {
    name: "Studora Free",
    slug: "free-monthly",
    tier: PlanTier.FREE,
    priceCents: 0,
    priceFormatted: "₦0",
    interval: "monthly",
    description: "Essential workspace access and course resources for everyday learning.",
    featured: false,
    features: [
      "Course workspace & dashboard access",
      "Public study resources for your enrolled courses",
      "5 Sage AI Assistant queries per day",
      "Basic PDF document processing (up to 5 pages)",
      "Track core study updates in your feed",
    ],
  },
  {
    name: "Studora Pro",
    slug: "pro-monthly",
    tier: PlanTier.PRO,
    priceCents: 250_000,
    priceFormatted: "₦2,500",
    interval: "monthly",
    description: "Designed for active students needing daily Sage AI study support and PDF document processing.",
    featured: false,
    features: [
      "Everything in Free",
      "50 Sage AI Assistant queries per day",
      "PDF Chat & Summarization (up to 30 pages)",
      "AI Practice Quizzes & Flashcard generation via Sage",
      "Assignment breakdown & study guidance via Sage",
      "Higher saved history capacity for generated work",
      "Unlimited resource downloads & priority discovery",
    ],
  },
  {
    name: "Studora Premium",
    slug: "premium-monthly",
    tier: PlanTier.PREMIUM,
    priceCents: 500_000,
    priceFormatted: "₦5,000",
    interval: "monthly",
    description: "Maximum academic performance with heavy Sage AI access and large document processing.",
    featured: true,
    features: [
      "Everything in Pro",
      "200 Sage AI Assistant queries per day (Unlimited)",
      "Large Document PDF Chat & Summarization (up to 100 pages)",
      "Past Questions Solver & Exam Practice via Sage",
      "Priority access to verified study materials",
      "Largest saved history for all generated study work",
      "Priority support for account & billing inquiries",
    ],
  },
];

async function getSubscriptionData(userId: string) {
  const [activeSubscription, dbPlans, recentPayments] = await Promise.all([
    prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING, SubscriptionStatus.PAST_DUE] },
      },
      orderBy: [{ currentPeriodEnd: "desc" }, { startedAt: "desc" }],
      include: {
        plan: true,
      },
    }),
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { priceCents: "asc" },
    }),
    prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        plan: { select: { name: true, tier: true } },
      },
    }),
  ]);

  return { activeSubscription, dbPlans, recentPayments };
}

function formatNaira(priceCents: number) {
  const naira = Math.floor(priceCents / 100);
  return `₦${naira.toLocaleString()}`;
}

function formatDate(date: Date | null | undefined) {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: SubscriptionStatus | "FREE" }) {
  if (status === SubscriptionStatus.ACTIVE) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Active
      </span>
    );
  }
  if (status === SubscriptionStatus.TRIALING) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-[12px] font-semibold text-indigo-600 dark:text-indigo-400">
        <Sparkles className="h-3.5 w-3.5" />
        Trialing
      </span>
    );
  }
  if (status === SubscriptionStatus.PAST_DUE) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[12px] font-semibold text-amber-600 dark:text-amber-400">
        <Clock className="h-3.5 w-3.5" />
        Past Due
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-1 text-[12px] font-semibold text-[var(--student-text-muted)]">
      Free Plan
    </span>
  );
}

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === PaymentStatus.SUCCESSFUL) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        Successful
      </span>
    );
  }
  if (status === PaymentStatus.PENDING) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[12px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
        <Clock className="h-3 w-3" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[12px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
      <ShieldAlert className="h-3 w-3" />
      Failed
    </span>
  );
}

export default async function StudentSubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ checkoutError?: string }>;
}) {
  const user = await requireStudentUser();
  const params = await searchParams;
  const { activeSubscription, dbPlans, recentPayments } = await getSubscriptionData(user.id);

  const currentTier = activeSubscription?.plan.tier ?? PlanTier.FREE;
  const currentPlanName = activeSubscription?.plan.name ?? "Studora Free";

  // Merge DB plans with default fallback structure
  const displayPlans = (dbPlans.length > 0 ? dbPlans : DEFAULT_PLANS).map((p) => {
    const fallback = DEFAULT_PLANS.find((df) => df.tier === p.tier);
    return {
      id: "id" in p ? p.id : undefined,
      slug: p.slug,
      name: p.name,
      tier: p.tier,
      priceCents: p.priceCents,
      priceFormatted: formatNaira(p.priceCents),
      interval: "interval" in p && typeof p.interval === "string" ? p.interval.toLowerCase() : "monthly",
      description: fallback?.description ?? "Study workspace plan.",
      featured: p.tier === PlanTier.PREMIUM,
      features: fallback?.features ?? [],
      providerPriceId: "providerPriceId" in p ? p.providerPriceId : null,
    };
  });

  return (
    <div className="space-y-7 pb-10 sm:space-y-8">
      {/* Header row */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--student-text-muted)]">
          <Link
            href="/student/settings"
            className="inline-flex items-center gap-1 hover:text-[var(--student-text)] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Settings
          </Link>
          <span>/</span>
          <span className="text-[var(--student-text)]">Subscription & Billing</span>
        </div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--student-text)]">
          Subscription & Billing
        </h1>
        <p className="max-w-[42rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
          Manage your active membership, view tool limits, upgrade your plan via Paystack, and track billing history.
        </p>
      </section>

      {/* Checkout error banner if redirected from checkout action */}
      {params.checkoutError ? (
        <div className="flex items-center gap-3 rounded-[18px] border border-rose-500/20 bg-rose-500/10 px-4 py-3.5 text-[14px] text-rose-700 dark:text-rose-400">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <p className="font-medium">
            {params.checkoutError === "rate-limited"
              ? "Too many checkout attempts. Please wait a bit before trying again."
              : params.checkoutError === "already-subscribed"
                ? "You already have an active subscription to this plan."
                : params.checkoutError === "invalid-plan"
                  ? "Selected plan is currently unavailable for checkout."
                  : "We could not start your checkout transaction. Please try again."}
          </p>
        </div>
      ) : null}

      {/* Active Subscription Overview Card */}
      <section className="relative overflow-hidden rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,rgba(29,155,240,0.06)_100%)] p-6 shadow-[0_16px_36px_rgba(29,155,240,0.08)]">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--student-accent)] text-white shadow-[0_6px_16px_rgba(29,155,240,0.3)]">
                {currentTier === PlanTier.PREMIUM ? (
                  <Crown className="h-5 w-5" />
                ) : currentTier === PlanTier.PRO ? (
                  <Zap className="h-5 w-5" />
                ) : (
                  <CreditCard className="h-5 w-5" />
                )}
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  Current Plan
                </p>
                <h2 className="text-[22px] font-bold tracking-tight text-[var(--student-text)]">
                  {currentPlanName}
                </h2>
              </div>
            </div>

            <p className="text-[14px] leading-6 text-[var(--student-text-muted)] max-w-xl">
              {currentTier === PlanTier.FREE
                ? "You are using the free student plan with standard daily tool quotas. Upgrade to unlock higher limits, PDF chat expansions, and past question solutions."
                : `Your ${currentPlanName} membership is active with Paystack recurring billing.`}
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0 sm:items-end">
            <StatusBadge status={activeSubscription?.status ?? "FREE"} />
            {activeSubscription?.currentPeriodEnd ? (
              <p className="text-[12px] text-[var(--student-text-muted)]">
                Renews on <span className="font-semibold text-[var(--student-text)]">{formatDate(activeSubscription.currentPeriodEnd)}</span>
              </p>
            ) : (
              <p className="text-[12px] text-[var(--student-text-muted)]">
                No active expiration
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Plan Selection / Upgrade Cards */}
      <section className="space-y-4">
        <div>
          <h2 className="text-[20px] font-bold tracking-tight text-[var(--student-text)]">
            Available Plans
          </h2>
          <p className="text-[14px] text-[var(--student-text-muted)]">
            Choose the right tier for your semester workload. Upgrade anytime with secure Paystack checkout.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {displayPlans.map((plan) => {
            const isCurrent = plan.tier === currentTier;

            return (
              <div
                key={plan.slug}
                className={`relative flex flex-col justify-between rounded-[24px] border p-6 shadow-sm transition ${
                  plan.featured
                    ? "border-[var(--student-accent-border)] bg-[linear-gradient(180deg,rgba(99,102,241,0.08)_0%,rgba(255,255,255,0.95)_35%)] dark:bg-[linear-gradient(180deg,rgba(99,102,241,0.12)_0%,rgba(15,23,42,0.95)_35%)]"
                    : "border-[var(--student-border)] dark:border-[var(--student-border-strong)] bg-[var(--student-surface)]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[var(--student-accent)]">
                        {plan.name}
                      </p>
                      <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-[2.2rem] font-extrabold tracking-tight text-[var(--student-text)]">
                          {plan.priceFormatted}
                        </span>
                        <span className="text-[13px] font-medium text-[var(--student-text-muted)]">
                          /{plan.interval}
                        </span>
                      </div>
                    </div>

                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Current
                      </span>
                    ) : plan.featured ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--student-accent)]">
                        <Sparkles className="h-3 w-3" /> Popular
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-3 text-[13.5px] leading-6 text-[var(--student-text-muted)]">
                    {plan.description}
                  </p>

                  {/* Feature Bullets */}
                  <div className="mt-6 space-y-2.5 border-t border-[var(--student-border)] pt-5">
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2.5 text-[13.5px] text-[var(--student-text-muted)]">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--student-accent)]" strokeWidth={2.5} />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Plan Action */}
                <div className="mt-8 pt-2">
                  {isCurrent ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex w-full items-center justify-center rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3.5 text-[14px] font-bold text-[var(--student-text-muted)] cursor-default"
                    >
                      Active Plan
                    </button>
                  ) : plan.tier === PlanTier.FREE ? (
                    <Link
                      href="/student/home"
                      className="inline-flex w-full items-center justify-center rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3.5 text-[14px] font-bold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                    >
                      Use Free Plan
                    </Link>
                  ) : (
                    <form action={startCheckout.bind(null, plan.slug)}>
                      <button
                        type="submit"
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-[16px] px-4 py-3.5 text-[14px] font-bold text-white shadow-md transition ${
                          plan.featured
                            ? "bg-[var(--student-accent)] hover:bg-[var(--student-accent-strong)] shadow-[0_8px_20px_rgba(29,155,240,0.3)]"
                            : "bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
                        }`}
                      >
                        Upgrade to {plan.name}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tool Limits Comparison Table */}
      <section className="space-y-4">
        <div>
          <h2 className="text-[20px] font-bold tracking-tight text-[var(--student-text)]">
            Feature & Tool Quotas
          </h2>
          <p className="text-[14px] text-[var(--student-text-muted)]">
            How daily usage limits compare across plans.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[24px] border border-[var(--student-border)] dark:border-[var(--student-border-strong)] bg-[var(--student-surface)] shadow-sm">
          <table className="w-full min-w-[580px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[12px] font-bold uppercase tracking-wider text-[var(--student-text-muted)]">
                <th className="px-5 py-3.5">Study Tool</th>
                <th className="px-5 py-3.5 text-center">Free</th>
                <th className="px-5 py-3.5 text-center">Pro</th>
                <th className="px-5 py-3.5 text-center">Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--student-border)] text-[var(--student-text)] font-medium">
              <tr>
                <td className="px-5 py-4 font-semibold">Sage AI Assistant queries</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">5 / day</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">50 / day</td>
                <td className="px-5 py-4 text-center font-bold text-[var(--student-accent)]">200 / day (Unlimited)</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold">PDF Document Processing</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Up to 5 pages</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Up to 30 pages</td>
                <td className="px-5 py-4 text-center font-bold text-[var(--student-accent)]">Up to 100 pages</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold">AI Quiz & Flashcard generation</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Basic via Sage</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Included in Sage</td>
                <td className="px-5 py-4 text-center font-bold text-[var(--student-accent)]">Expanded in Sage</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold">Assignment & Exam Guidance</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Not included</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Included in Sage</td>
                <td className="px-5 py-4 text-center font-bold text-[var(--student-accent)]">Priority in Sage</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold">Saved Study History</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Basic</td>
                <td className="px-5 py-4 text-center text-[var(--student-text-muted)]">Expanded</td>
                <td className="px-5 py-4 text-center font-bold text-[var(--student-accent)]">Unlimited History</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Payment History Section */}
      <section className="space-y-4">
        <div>
          <h2 className="text-[20px] font-bold tracking-tight text-[var(--student-text)]">
            Billing History
          </h2>
          <p className="text-[14px] text-[var(--student-text-muted)]">
            Your recent Paystack payment transactions.
          </p>
        </div>

        {recentPayments.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[var(--student-border)] bg-[var(--student-surface-alt)] p-8 text-center">
            <CreditCard className="mx-auto h-8 w-8 text-[var(--student-text-soft)]" />
            <p className="mt-2 text-[14px] font-semibold text-[var(--student-text)]">No payments yet</p>
            <p className="mt-1 text-[13px] text-[var(--student-text-muted)]">
              When you complete a plan upgrade via Paystack, transaction records will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[24px] border border-[var(--student-border)] dark:border-[var(--student-border-strong)] bg-[var(--student-surface)] shadow-sm">
            <table className="w-full min-w-[580px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[12px] font-bold uppercase tracking-wider text-[var(--student-text-muted)]">
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Plan</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--student-border)] font-medium text-[var(--student-text)]">
                {recentPayments.map((pmt) => (
                  <tr key={pmt.id}>
                    <td className="px-5 py-4 font-mono text-[13px] text-[var(--student-text-muted)]">
                      {pmt.reference}
                    </td>
                    <td className="px-5 py-4 font-semibold">{pmt.plan?.name ?? "Studora Plan"}</td>
                    <td className="px-5 py-4">{formatNaira(pmt.amountCents)}</td>
                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={pmt.status} />
                    </td>
                    <td className="px-5 py-4 text-[13px] text-[var(--student-text-muted)]">
                      {formatDate(pmt.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
