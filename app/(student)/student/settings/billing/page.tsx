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

export const revalidate = 0;

function formatNaira(priceCents: number) {
  const naira = Math.floor(priceCents / 100);
  return `NGN ${naira.toLocaleString("en-NG")}`;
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
      Failed
    </span>
  );
}

export default async function StudentBillingPage() {
  const user = await requireStudentUser();
  const { activeSubscription, plans, recentPayments } = await getStudentBillingData(user.id);
  const latestPayment = recentPayments[0] ?? null;
  const activePlanName = activeSubscription
    ? plans.find((plan) => plan.tier === activeSubscription.plan.tier)?.name ?? activeSubscription.plan.name
    : "No paid plan";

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
          <span className="text-[var(--student-text)]">Billing</span>
        </div>
        <h1 className="text-[28px] font-medium leading-tight tracking-tight text-[var(--student-text)] sm:text-[34px]">
          Billing
        </h1>
        <p className="max-w-[46rem] text-[14px] leading-6 text-[var(--student-text-muted)]">
          Review Paystack payments, invoices, renewal dates, and billing status for your
          Sage subscription.
        </p>
      </section>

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
                    ? "Your Sage plan is managed through Paystack. Payment records and invoice links appear below after checkout."
                    : "You are currently on the free Sage allowance. Upgrade from Subscription when you are ready."}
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
            Recent Paystack transactions for this account.
          </p>
        </div>

        {recentPayments.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-[var(--student-border)] bg-[var(--student-surface-alt)] p-8 text-center">
            <ReceiptText className="mx-auto h-8 w-8 text-[var(--student-text-soft)]" />
            <p className="mt-3 text-[14px] font-semibold text-[var(--student-text)]">
              No payments yet
            </p>
            <p className="mx-auto mt-1 max-w-[28rem] text-[13px] leading-5 text-[var(--student-text-muted)]">
              When you upgrade Sage through Paystack, your payment reference, status,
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
                    <td className="px-5 py-4">{formatNaira(payment.amountCents)}</td>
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
              plan names, Sage limits, renewal dates, and payment history can stay consistent.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
