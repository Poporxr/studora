import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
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
import { subscriptionState } from "@/lib/subscription-policy";
import { requireStudentUser } from "@/lib/auth/current-user";
import {
  getStudentBillingData,
  type SagePlanDisplay,
} from "@/lib/student-billing-data";
import { CheckoutSubmitButton } from "./checkout-submit-button";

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
      {status === "TRIALING" ? "Trial" : status === "CANCELED" ? "Renewal off" : "Free Plan"}
    </span>
  );
}

function PlanCard({
  currentSlug,
  hasSubscription,
  plan,
}: {
  currentSlug: string | null;
  hasSubscription: boolean;
  plan: SagePlanDisplay;
}) {
  const isCurrent = currentSlug === plan.slug || (!hasSubscription && plan.tier === PlanTier.FREE);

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
        ) : hasSubscription ? (
          <Link href="/student/settings/billing" className="inline-flex w-full justify-center rounded-[14px] border border-[var(--student-border)] px-4 py-3 text-sm font-semibold">Manage current subscription</Link>
        ) : plan.tier === PlanTier.FREE ? (
          <Link
            href="/student/sage"
            className="inline-flex w-full items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] font-bold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
          >
            Continue free
          </Link>
        ) : !plan.providerPriceId ? (
          <p className="text-sm text-[var(--student-text-muted)]">Not available for checkout</p>
        ) : (
          <form action={startCheckout.bind(null, plan.slug, "/student/settings/subscription")}>
            <CheckoutSubmitButton label={`Upgrade to ${plan.name.replace("Studora ", "")}`} />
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
  const { activeSubscription, plans } = await getStudentBillingData(user.id);

  const currentTier = activeSubscription?.plan.tier ?? PlanTier.FREE;
  const state = subscriptionState(activeSubscription);
  const currentPlanName =
    activeSubscription?.plan.name ??
    "Studora Free";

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
          Studora subscription
        </h1>
        <p className="max-w-[46rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
          Pick a Studora plan and continue through Paystack checkout.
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
                : params.checkoutError === "billing-conflict"
                  ? "You have a current subscription or a pending payment. Open Billing before starting another checkout."
                : params.checkoutError === "invalid-plan"
                  ? "Selected plan is currently unavailable for checkout."
                  : "We could not start your checkout transaction. Please try again."}
          </p>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-[22px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft)_0%,var(--student-surface)_56%)] p-5 shadow-[0_16px_34px_rgba(29,155,240,0.08)] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-4 lg:max-w-[46rem]">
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
              Free users get basic Sage chat with short history. Paid Studora plans unlock richer
              Sage context for documents, posts, bookmarks, and longer study sessions.
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 lg:min-w-[260px]">
            <div className="flex items-center justify-between gap-3">
              <StatusBadge status={state === "past_due" ? "PAST_DUE" : state === "ending" ? "CANCELED" : activeSubscription?.status ?? "FREE"} />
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
                  {state === "ending" ? "Access ends " : state === "past_due" ? "Renewal was due " : "Renews on "}
                  <span className="font-semibold text-[var(--student-text)]">
                    {formatDate(activeSubscription.currentPeriodEnd)}
                  </span>
                </>
              ) : (
                "No paid renewal is active on this account."
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
            Plans
          </h2>
          <p className="text-[14px] leading-6 text-[var(--student-text-muted)]">
            Choose the Studora plan that matches how often you study.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.slug} currentSlug={activeSubscription?.plan.slug ?? null} hasSubscription={Boolean(activeSubscription)} plan={plan} />
          ))}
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
