import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  FileText,
  MessageSquareText,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import {
  PlanTier,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import { startCheckout } from "@/app/billing/actions";
import { requireStudentUser } from "@/lib/auth/current-user";
import {
  getStudentBillingData,
  type SagePlanDisplay,
} from "@/lib/student-billing-data";

export const revalidate = 0;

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

  if (status === SubscriptionStatus.PAST_DUE) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[12px] font-semibold text-amber-600 dark:text-amber-400">
        <Clock className="h-3.5 w-3.5" />
        Payment due
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-1 text-[12px] font-semibold text-[var(--student-text-muted)]">
      Free Plan
    </span>
  );
}

function YesNo({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={
        enabled
          ? "font-semibold text-[var(--student-text)]"
          : "text-[var(--student-text-muted)]"
      }
    >
      {enabled ? "Included" : "Not included"}
    </span>
  );
}

function PlanCard({
  currentTier,
  plan,
}: {
  currentTier: PlanTier;
  plan: SagePlanDisplay;
}) {
  const isCurrent = currentTier === plan.tier;

  return (
    <article
      className={`relative flex min-h-full flex-col rounded-[22px] border p-5 shadow-[var(--student-shadow)] ${
        plan.featured
          ? "border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,var(--student-surface)_38%)]"
          : "border-[var(--student-border)] bg-[var(--student-surface)] dark:border-[var(--student-border-strong)]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--student-accent)]">
            {plan.name}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-[30px] font-semibold leading-none tracking-tight text-[var(--student-text)] sm:text-[34px]">
              {plan.priceFormatted}
            </span>
            <span className="text-[13px] font-medium text-[var(--student-text-muted)]">
              /{plan.interval}
            </span>
          </div>
        </div>

        {isCurrent ? (
          <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-emerald-600 dark:text-emerald-400">
            Current
          </span>
        ) : plan.featured ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--student-accent)]">
            <Sparkles className="h-3 w-3" />
            Best value
          </span>
        ) : null}
      </div>

      <p className="mt-3 text-[13.5px] leading-6 text-[var(--student-text-muted)]">
        {plan.description}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2.5 text-[13px]">
        <div className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--student-text-soft)]">
            Daily Sage
          </p>
          <p className="mt-1 font-semibold text-[var(--student-text)]">
            {plan.dailyMessages} messages
          </p>
        </div>
        <div className="rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--student-text-soft)]">
            History
          </p>
          <p className="mt-1 font-semibold text-[var(--student-text)]">
            {plan.chatRetentionDays ? `${plan.chatRetentionDays} days` : "Long-term"}
          </p>
        </div>
      </div>

      <div className="mt-5 flex-1 space-y-2.5 border-t border-[var(--student-border)] pt-5">
        {plan.features.map((feature) => (
          <div
            key={feature}
            className="flex items-start gap-2.5 text-[13.5px] leading-5 text-[var(--student-text-muted)]"
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--student-accent)]" strokeWidth={2.5} />
            <span>{feature}</span>
          </div>
        ))}
      </div>

      <div className="mt-6">
        {isCurrent ? (
          <button
            type="button"
            disabled
            className="inline-flex w-full items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3 text-[14px] font-bold text-[var(--student-text-muted)]"
          >
            Active plan
          </button>
        ) : plan.tier === PlanTier.FREE ? (
          <Link
            href="/student/sage"
            className="inline-flex w-full items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] font-bold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
          >
            Continue free
          </Link>
        ) : (
          <form action={startCheckout.bind(null, plan.slug, "/student/settings/subscription")}>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-4 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
            >
              Upgrade to {plan.name.replace("Studora ", "")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </article>
  );
}

export default async function StudentSubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ checkoutError?: string }>;
}) {
  const user = await requireStudentUser();
  const params = await searchParams;
  const { activeSubscription, creditBalance, plans } = await getStudentBillingData(user.id);

  const currentTier = activeSubscription?.plan.tier ?? PlanTier.FREE;
  const currentPlanName =
    plans.find((plan) => plan.tier === currentTier)?.name ??
    activeSubscription?.plan.name ??
    "Studora Free";
  const currentPlan = plans.find((plan) => plan.tier === currentTier) ?? plans[0];
  const monthlyCredits = creditBalance?.monthlyCredits ?? currentPlan?.monthlyCredits ?? 0;
  const usedCredits = creditBalance?.usedCredits ?? 0;
  const remainingCredits = Math.max(0, monthlyCredits - usedCredits);

  return (
    <div className="space-y-7 pb-10 sm:space-y-8">
      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-[var(--student-text-muted)]">
          <Link
            href="/student/settings"
            className="inline-flex items-center gap-1 transition hover:text-[var(--student-text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Settings
          </Link>
          <span>/</span>
          <span className="text-[var(--student-text)]">Subscription</span>
        </div>
        <h1 className="text-[28px] font-medium leading-tight tracking-tight text-[var(--student-text)] sm:text-[34px]">
          Sage subscription
        </h1>
        <p className="max-w-[46rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
          Choose how much Sage access your study workflow needs. Billing details, invoices,
          and payment history now live on the Billing page.
        </p>
      </section>

      {params.checkoutError ? (
        <div className="flex items-start gap-3 rounded-[18px] border border-rose-500/20 bg-rose-500/10 px-4 py-3.5 text-[14px] text-rose-700 dark:text-rose-400">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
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

      <section className="overflow-hidden rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft)_0%,var(--student-surface)_56%)] p-5 shadow-[0_16px_34px_rgba(29,155,240,0.08)] sm:p-6">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-[var(--student-accent)] text-white shadow-[0_8px_18px_rgba(29,155,240,0.24)]">
                {currentTier === PlanTier.PREMIUM ? (
                  <Crown className="h-5 w-5" />
                ) : (
                  <MessageSquareText className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  Current plan
                </p>
                <h2 className="text-[22px] font-semibold tracking-tight text-[var(--student-text)]">
                  {currentPlanName}
                </h2>
              </div>
            </div>
            <p className="max-w-[42rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
              Free users get basic Sage chat with short history. Paid plans unlock
              document uploads, post explanations, bookmark context, longer history,
              while Studora Pro adds the subscriber badge.
            </p>
          </div>

          <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4">
            <div className="flex items-center justify-between gap-3">
              <StatusBadge status={activeSubscription?.status ?? "FREE"} />
              <Link
                href="/student/settings/billing"
                className="text-[13px] font-semibold text-[var(--student-accent)] hover:underline"
              >
                View billing
              </Link>
            </div>
            <p className="mt-3 text-[13px] leading-5 text-[var(--student-text-muted)]">
              {activeSubscription?.currentPeriodEnd ? (
                <>
                  Renews on{" "}
                  <span className="font-semibold text-[var(--student-text)]">
                    {formatDate(activeSubscription.currentPeriodEnd)}
                  </span>
                </>
              ) : (
                "No paid renewal is active on this account."
              )}
            </p>
            <div className="mt-4 rounded-[14px] bg-[var(--student-surface-alt)] px-3 py-2">
              <p className="text-[12px] font-semibold text-[var(--student-text)]">
                {remainingCredits.toLocaleString("en-NG")} of {monthlyCredits.toLocaleString("en-NG")} Sage credits left
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--student-text-muted)]">
                Credits reset monthly and are used in the background.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)]">
          <MessageSquareText className="h-5 w-5 text-[var(--student-accent)]" />
          <p className="mt-3 text-[14px] font-semibold text-[var(--student-text)]">
            More Sage answers each day
          </p>
          <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
            Paid plans give you higher daily Sage messages for revision, assignments, and exam prep.
          </p>
        </div>
        <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)]">
          <BookOpenCheck className="h-5 w-5 text-[var(--student-accent)]" />
          <p className="mt-3 text-[14px] font-semibold text-[var(--student-text)]">
            Ask Sage about your materials
          </p>
          <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
            Upload documents, open saved materials, and ask Sage to explain posts or bookmarks.
          </p>
        </div>
        <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)]">
          <BadgeCheck className="h-5 w-5 text-[var(--student-accent)]" />
          <p className="mt-3 text-[14px] font-semibold text-[var(--student-text)]">
            Subscriber badge
          </p>
          <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
            Studora Pro can show a subscriber badge that is separate from admin-awarded contributor badges.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
            Plans
          </h2>
          <p className="text-[14px] leading-6 text-[var(--student-text-muted)]">
            Choose the plan that matches how often you use Sage. Credits are tracked
            quietly in the background for fair usage.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.slug} currentTier={currentTier} plan={plan} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
            Sage access matrix
          </h2>
          <p className="text-[14px] leading-6 text-[var(--student-text-muted)]">
            This is the source of truth the mobile app can mirror.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)] dark:border-[var(--student-border-strong)]">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
                <th className="px-5 py-3.5">Sage capability</th>
                {plans.map((plan) => (
                  <th key={plan.slug} className="px-5 py-3.5 text-center">
                    {plan.name.replace("Studora ", "")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--student-border)]">
              <tr>
                <td className="px-5 py-4 font-semibold text-[var(--student-text)]">
                  Daily messages
                </td>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-5 py-4 text-center text-[var(--student-text-muted)]">
                    {plan.dailyMessages}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[var(--student-text)]">
                  Internal monthly credits
                </td>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-5 py-4 text-center text-[var(--student-text-muted)]">
                    {plan.monthlyCredits.toLocaleString("en-NG")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[var(--student-text)]">
                  Chat history
                </td>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-5 py-4 text-center text-[var(--student-text-muted)]">
                    {plan.chatRetentionDays ? `${plan.chatRetentionDays} days` : "Long-term"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[var(--student-text)]">
                  Document uploads
                </td>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-5 py-4 text-center">
                    <YesNo enabled={plan.canUploadDocuments} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[var(--student-text)]">
                  Ask Sage about posts
                </td>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-5 py-4 text-center">
                    <YesNo enabled={plan.canAskAboutPosts} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[var(--student-text)]">
                  Open bookmarks in Sage
                </td>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-5 py-4 text-center">
                    <YesNo enabled={plan.canOpenBookmarks} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[var(--student-text)]">
                  Subscriber badge
                </td>
                {plans.map((plan) => (
                  <td key={plan.slug} className="px-5 py-4 text-center">
                    <YesNo enabled={plan.subscriptionBadge} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)] dark:border-[var(--student-border-strong)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--student-accent)]" />
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight text-[var(--student-text)]">
                Need receipts or payment details?
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
                Billing history, invoices, and Paystack payment references are managed separately.
              </p>
            </div>
          </div>
          <Link
            href="/student/settings/billing"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3 text-[14px] font-bold text-[var(--student-text)] transition hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)]"
          >
            Open billing
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
