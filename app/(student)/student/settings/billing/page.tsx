import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  ReceiptText,
  ShieldAlert,
} from "lucide-react";

import {
  PaymentStatus,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentBillingData } from "@/lib/student-billing-data";
import { toMobileBillingPayload } from "@/lib/student-billing-data";
import { manageSubscription, startCheckout } from "@/app/billing/actions";

export const revalidate = 0;

function formatNaira(priceCents: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(priceCents / 100);
}

function formatDate(date: Date | null | undefined) {
  if (!date) return "N/A";
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === PaymentStatus.SUCCESSFUL) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        Successful
      </span>
    );
  }

  if (status === PaymentStatus.PENDING) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[12px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
        <Clock className="h-3 w-3" />
        Pending
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[12px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
      <ShieldAlert className="h-3 w-3" />
      {status === PaymentStatus.REFUNDED ? "Refunded" : status === PaymentStatus.CANCELED ? "Canceled" : "Failed"}
    </span>
  );
}

export default async function StudentBillingPage({ searchParams }: { searchParams: Promise<{ managementError?: string; checkoutError?: string }> }) {
  const user = await requireStudentUser();
  const params = await searchParams;
  const data = await getStudentBillingData(user.id);
  const { activeSubscription, plans, recentPayments } = data;
  const billing = toMobileBillingPayload(data);
  const latestPayment = recentPayments[0] ?? null;
  const activePlanName = activeSubscription
    ? plans.find((plan) => plan.tier === activeSubscription.plan.tier)?.name ?? activeSubscription.plan.name
    : "No paid plan";

  return (
    <div className="space-y-7 pb-10 sm:space-y-8">
      {params.managementError || params.checkoutError ? <p role="alert" className="rounded-xl border border-amber-300 p-4 text-sm">{params.managementError ? "Subscription management could not be opened. Try again or contact support." : params.checkoutError === "billing-conflict" ? "Another subscription or checkout needs attention. Review Billing before paying again." : "Checkout could not be started. Check your payment status before trying again."}</p> : null}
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
          <span className="text-[var(--student-text)]">Billing</span>
        </div>
        <h1 className="text-[28px] font-medium leading-tight tracking-tight text-[var(--student-text)] sm:text-[34px]">
          Billing
        </h1>
        <p className="max-w-[46rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
          Review payments, renewal dates, and billing status for your
          Studora subscription.
        </p>
      </section>

      {billing.billingSubscriptions.length > 1 ? <p role="alert" className="text-sm text-amber-700">You have overlapping subscriptions. Stop unwanted renewals below and contact support if you were charged twice.</p> : null}
      {billing.billingSubscriptions.map((subscription) => <section key={subscription.id} className="space-y-3 rounded-2xl border border-[var(--student-border)] p-5">
        <h2 className="font-semibold">{subscription.name} · {subscription.provider === "APPLE" ? "App Store" : subscription.provider === "GOOGLE" ? "Google Play" : subscription.provider}</h2>
        <p className="text-sm">{subscription.state === "ending" ? `Renewal is off. Access ends ${formatDate(subscription.accessUntil ? new Date(subscription.accessUntil) : null)}.` : subscription.state === "past_due" && subscription.provider === "PAYSTACK" ? "Your renewal was missed. Paystack does not retry automatically. Restart to begin a new paid period." : "Manage renewal and payment details with your provider."}</p>
        {subscription.canManage ? <form action={manageSubscription}><input type="hidden" name="subscriptionId" value={subscription.id} /><button className="rounded-xl border px-4 py-2 text-sm font-semibold">Open subscription management</button></form> : <Link href="/student/help" className="text-sm underline">Contact support</Link>}
      </section>)}
      {billing.restartPlanSlug && !billing.pendingPayment && !billing.checkoutReservation ? <section className="space-y-3 rounded-2xl border border-[var(--student-border)] p-5"><p className="text-sm">Restarting stops the old renewal schedule and ends its grace access. A new paid period begins after payment is verified.</p><form action={startCheckout.bind(null, billing.restartPlanSlug, "/student/settings/billing")}><button className="rounded-xl bg-[var(--student-accent)] px-4 py-3 text-sm font-semibold text-white">Restart subscription</button></form></section> : null}
      {billing.checkoutReservation ? <p role="alert" className="text-sm">A store checkout is awaiting confirmation. Open Billing in the mobile app and restore purchases. Contact support if it remains unresolved; do not purchase again.</p> : null}
      {billing.pendingPayment ? <p className="text-sm">A payment is awaiting confirmation. <Link className="underline" href={`/billing/callback?reference=${encodeURIComponent(billing.pendingPayment.reference)}`}>Check payment status</Link>. Do not start another payment while it is pending.</p> : null}

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(135deg,var(--student-accent-soft)_0%,var(--student-surface)_58%)] p-5 shadow-[0_16px_34px_rgba(29,155,240,0.08)] sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-[var(--student-accent)] text-white shadow-[0_8px_18px_rgba(29,155,240,0.24)]">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--student-accent)]">
                  Billing status
                </p>
                <h2 className="mt-1 text-[22px] font-semibold tracking-tight text-[var(--student-text)]">
                  {activePlanName}
                </h2>
                <p className="mt-2 max-w-[34rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
                  {activeSubscription
                    ? "Your subscription and payment records are shown below. Store receipts are provided by Apple or Google."
                    : "You are currently on the free Studora plan. Upgrade from Subscription when you are ready."}
                </p>
              </div>
            </div>

            <Link
              href="/student/settings/subscription"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-4 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
            >
              Manage plan
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)] dark:border-[var(--student-border-strong)]">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
              Next renewal
            </p>
            <p className="mt-2 text-[20px] font-semibold text-[var(--student-text)]">
              {formatDate(activeSubscription?.currentPeriodEnd)}
            </p>
            <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
              {activeSubscription?.status === SubscriptionStatus.PAST_DUE
                ? "Paystack is retrying your payment."
                : "Shown once a paid subscription is active."}
            </p>
          </div>
          <div className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)] dark:border-[var(--student-border-strong)]">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--student-text-soft)]">
              Last payment
            </p>
            <p className="mt-2 text-[20px] font-semibold text-[var(--student-text)]">
              {latestPayment ? formatNaira(latestPayment.amountCents) : "N/A"}
            </p>
            <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
              {latestPayment ? formatDate(latestPayment.paidAt ?? latestPayment.createdAt) : "No payment yet."}
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
            Payment history
          </h2>
          <p className="text-[14px] leading-6 text-[var(--student-text-muted)]">
            Recent transactions for this account. Store records appear after provider confirmation.
          </p>
        </div>

        {recentPayments.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-[var(--student-border)] bg-[var(--student-surface-alt)] p-8 text-center">
            <ReceiptText className="mx-auto h-8 w-8 text-[var(--student-text-soft)]" />
            <p className="mt-3 text-[14px] font-semibold text-[var(--student-text)]">
              No payments yet
            </p>
            <p className="mx-auto mt-1 max-w-[28rem] text-[13px] leading-5 text-[var(--student-text-muted)]">
              When you upgrade through Paystack, your payment reference, status,
              and invoice details will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)] dark:border-[var(--student-border-strong)]">
            <table className="w-full min-w-[760px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Plan</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--student-border)] font-medium text-[var(--student-text)]">
                {recentPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-5 py-4 font-mono text-[13px] text-[var(--student-text-muted)]">
                      {payment.reference}
                    </td>
                    <td className="px-5 py-4 font-semibold">
                      {payment.plan?.name ?? "Studora plan"}
                    </td>
                    <td className="px-5 py-4">{payment.amountKnown ? formatNaira(payment.amountCents, payment.currency) : "Amount unavailable"}</td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <PaymentStatusBadge status={payment.status} />
                        {payment.failureReason || payment.gatewayResponse ? (
                          <p className="max-w-[220px] text-[11px] leading-4 text-[var(--student-text-muted)]">
                            {payment.failureReason ?? payment.gatewayResponse}
                          </p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[13px] text-[var(--student-text-muted)]">
                      {formatDate(payment.paidAt ?? payment.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {payment.invoice?.pdfUrl ? (
                        <Link
                          href={payment.invoice.pdfUrl}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-1.5 text-[12px] font-bold text-[var(--student-text)] transition hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </Link>
                      ) : (
                        <span className="text-[13px] text-[var(--student-text-muted)]">
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-5 shadow-[var(--student-shadow)] dark:border-[var(--student-border-strong)]">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--student-accent)]" />
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight text-[var(--student-text)]">
              Mobile integration note
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
              This page uses the same shared billing data as the mobile billing endpoint, so
              plan names, renewal dates, and payment history can stay consistent.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
