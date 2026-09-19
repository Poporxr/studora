import Link from "next/link";
import type { toMobileBillingPayload } from "@/lib/student-billing-data";
import { settingsSurface } from "./settings-screen";

export type BillingData = ReturnType<typeof toMobileBillingPayload>;
export function billingAmount(amount: number, currency = "NGN") { return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount / 100); }
export function billingDate(value?: string | Date | null) { return value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not available"; }
export function billingPeriod(value: string) { return value.toLowerCase() === "yearly" ? "year" : value.toLowerCase() === "termly" ? "term" : "month"; }
export function BillingStatus({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const labels: Record<string, string> = { free: "Free", active: "Active", trialing: "Trial", ending: "Renewal off", past_due: "Payment due", successful: "Paid", pending: "Pending", failed: "Failed", refunded: "Refunded", canceled: "Canceled" };
  return <span className={`text-xs font-bold ${["pending", "past_due"].includes(normalized) ? "text-amber-600 dark:text-amber-400" : normalized === "failed" ? "text-red-600 dark:text-red-400" : ["active", "successful"].includes(normalized) ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--student-text-muted)]"}`}>{labels[normalized] ?? status}</span>;
}
export function CurrentPlanSummary({ data, showLink = false }: { data: BillingData; showLink?: boolean }) {
  const subscription = data.subscription;
  return <div className={settingsSurface}>
    <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-[var(--student-text-muted)]">YOUR PLAN</span><BillingStatus status={data.state} /></div>
    <h2 className="mt-2 text-[23px] font-bold">{data.currentPlan.name}</h2>
    <p className="mt-2 text-sm leading-5 text-[var(--student-text-muted)]">{data.state === "past_due" ? `Payment needs attention. Your access continues until ${billingDate(data.accessUntil)}.` : data.state === "ending" ? `Renewal is off. Your access ends ${billingDate(subscription?.currentPeriodEnd)}.` : subscription ? `${subscription.currentPeriodEnd ? `Renews ${billingDate(subscription.currentPeriodEnd)}` : "No scheduled renewal"}${subscription.plan.priceCents ? ` · ${billingAmount(subscription.plan.priceCents, subscription.plan.currency)} / ${billingPeriod(subscription.plan.interval)}` : ""}` : "Your everyday study essentials, with no subscription charge."}</p>
    {showLink && <Link href="/student/settings/subscription" className="mt-3 flex min-h-11 items-center text-sm font-bold text-[var(--student-accent)]">View plan and usage</Link>}
  </div>;
}
