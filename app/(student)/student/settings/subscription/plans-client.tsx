"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, ChevronDown, CreditCard, RefreshCw } from "lucide-react";
import { startCheckout } from "@/app/billing/actions";
import { BillingData, CurrentPlanSummary, billingAmount, billingDate, billingPeriod } from "../_components/billing-ui";
import { SettingsScreen, settingsButton, settingsSurface } from "../_components/settings-screen";
import { CheckoutSubmitButton } from "./checkout-submit-button";

export function PlansClient({ data, checkoutError }: { data: BillingData; checkoutError?: string }) {
  const [tier, setTier] = useState("PRO");
  const [interval, setInterval] = useState("monthly");
  const [expanded, setExpanded] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const router = useRouter();
  const paid = data.plans.filter(plan => plan.tier !== "FREE");
  const intervals = ["monthly", "termly", "yearly"].filter(value => paid.some(plan => plan.interval.toLowerCase() === value));
  const selectedInterval = intervals.includes(interval) ? interval : intervals[0];
  const options = paid.filter(plan => plan.interval.toLowerCase() === selectedInterval);
  const selected = options.find(plan => plan.tier === tier) ?? options[0];
  const credits = data.sageCredits;
  return <SettingsScreen title="Your plan" action={<button aria-label="Refresh your plan" disabled={refreshing} onClick={() => startRefresh(() => router.refresh())} className="p-3"><RefreshCw size={18} className={refreshing ? "animate-spin" : ""} /></button>}>
    {checkoutError && <p role="alert" className="rounded-2xl bg-amber-500/10 p-4 text-sm">{checkoutError === "billing-conflict" ? "A subscription or checkout needs attention. Open Billing before paying again." : checkoutError === "rate-limited" ? "Too many checkout attempts. Please wait before trying again." : checkoutError === "invalid-plan" ? "This plan is not available for checkout." : "Couldn't start checkout. Check Billing for any pending payment before trying again."} <Link href="/student/settings/billing" className="underline">Open Billing</Link></p>}
    <CurrentPlanSummary data={data} />
    <div className={settingsSurface}>
      <div className="flex justify-between gap-3 text-sm"><h2 className="font-semibold">Sage credits</h2><strong>{credits.remaining.toLocaleString()} left</strong></div>
      <progress aria-label="Monthly Sage credits used" value={credits.used} max={Math.max(1, credits.monthly)} className="my-3 block h-1.5 w-full overflow-hidden rounded-full accent-[var(--student-accent)]" />
      <p className="text-[13px] leading-5 text-[var(--student-text-muted)]">{credits.used.toLocaleString()} of {credits.monthly.toLocaleString()} used · Resets {billingDate(credits.resetAt)}</p>
      <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">Up to {data.currentPlan.dailyMessages} messages a day. Document questions use 5 credits; post and starred-item questions use 2.</p>
    </div>
    <div className="pt-3"><h2 className="text-[21px] font-bold">More room to study</h2><p className="mt-1 text-sm text-[var(--student-text-muted)]">Compare the access that fits your routine.</p></div>
    {!!intervals.length && <div role="group" aria-label="Billing interval" className="flex rounded-full bg-[var(--student-surface-alt)] p-1">{intervals.map(value => <button key={value} aria-pressed={selectedInterval === value} onClick={() => setInterval(value)} className={`min-h-11 flex-1 rounded-full px-2 py-2 text-sm font-semibold capitalize ${selectedInterval === value ? "bg-[var(--student-surface)] shadow-sm" : "text-[var(--student-text-muted)]"}`}>{value}</button>)}</div>}
    <div role="group" aria-label="Choose your plan" className="space-y-3">{options.map(plan => {
      const active = plan.slug === selected?.slug;
      const monthly = paid.find(item => item.tier === plan.tier && item.interval.toLowerCase() === "monthly" && item.currency === plan.currency);
      const saving = selectedInterval === "yearly" && monthly && monthly.priceCents > 0 ? Math.round((1 - plan.priceCents / (monthly.priceCents * 12)) * 100) : 0;
      return <button type="button" key={plan.slug} aria-pressed={active} onClick={() => setTier(plan.tier)} className={`${settingsSurface} block w-full text-left ${active ? "!border-[var(--student-accent)]" : ""}`}>
        <span className="flex items-start gap-3"><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><strong className="text-lg">{plan.name}</strong>{data.subscription?.plan.slug === plan.slug && <span className="text-[11px] font-bold text-[var(--student-accent)]">CURRENT</span>}{saving > 0 && <span className="text-[11px] font-bold text-emerald-600">SAVE {saving}%</span>}</span><span className="mt-2 block text-[22px] font-bold">{billingAmount(plan.priceCents, plan.currency)}<span className="text-[13px] font-medium text-[var(--student-text-muted)]"> / {billingPeriod(plan.interval)}</span></span></span><span className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${active ? "border-[var(--student-accent)] bg-[var(--student-accent)] text-white" : "border-[var(--student-border)]"}`}>{active && <Check size={14} strokeWidth={3} />}</span></span>
        <span className="mt-3 block text-sm text-[var(--student-text-muted)]">{plan.sage.dailyMessages} messages/day · {plan.sage.monthlyCredits.toLocaleString()} credits/month</span>
        <span className="mt-1 block text-[13px] text-[var(--student-text-muted)]">{plan.sage.chatRetentionDays === null ? "Long-term history" : `${plan.sage.chatRetentionDays}-day history`}{plan.subscriptionBadge ? " · Pro badge" : ""}</span>
        {active && <span className="mt-3 block space-y-2">{plan.features.slice(2).map(feature => <span key={feature} className="flex gap-2 text-[13px] leading-5"><Check size={15} className="mt-0.5 shrink-0 text-[var(--student-accent)]" />{feature}</span>)}</span>}
      </button>;
    })}{!options.length && <p className={settingsSurface}>No paid plans are available right now. Your current access is unchanged.</p>}</div>
    <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="flex min-h-12 w-full items-center justify-between text-sm font-semibold">Compare all features<ChevronDown size={18} className={expanded ? "rotate-180" : ""} /></button>
    {expanded && [...data.plans.filter(plan => plan.tier === "FREE").slice(0, 1), ...options].map(plan => <div key={plan.slug} className={settingsSurface}><h3 className="mb-2 font-bold">{plan.name}</h3>{plan.features.map(feature => <p key={feature} className="py-1 text-[13px] text-[var(--student-text-muted)]">{feature}</p>)}</div>)}
    <Link href="/student/settings/billing" className="flex min-h-12 items-center gap-3 text-sm font-semibold"><CreditCard size={19} />Billing and payment history</Link>
    <div className="flex justify-center gap-6 text-xs text-[var(--student-text-muted)]"><Link className="py-3" href="/student/settings/terms">Terms</Link><Link className="py-3" href="/student/settings/privacy-policy">Privacy</Link></div>
    <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-10 -mx-1 border-t border-[var(--student-border)] bg-[var(--student-surface)] px-1 pb-3 pt-3 lg:bottom-0">
      {data.pendingPayment ? <><p className="mb-2 text-center text-xs">A payment is awaiting confirmation. Check it before paying again.</p><Link href={`/student/settings/payment?reference=${encodeURIComponent(data.pendingPayment.reference)}`} className={settingsButton}>Check pending payment</Link></> : data.subscription || data.checkoutReservation || data.billingSubscriptions.length ? <><p className="mb-2 text-center text-xs text-[var(--student-text-muted)]">Check your subscription or pending checkout in Billing before starting another purchase.</p><Link href="/student/settings/billing" className={settingsButton}>Manage current subscription</Link></> : selected ? <><p className="mb-2 text-center text-xs text-[var(--student-text-muted)]">{billingAmount(selected.priceCents, selected.currency)} billed {selected.interval.toLowerCase()}. Renews until canceled.</p><form action={startCheckout.bind(null, selected.slug, "/student/settings/subscription")}><CheckoutSubmitButton disabled={!selected.checkout.allowed || refreshing} label={`Continue with ${selected.name.replace(/^Studora\s+/, "")}`} /></form>{!selected.checkout.allowed && <p className="mt-2 text-center text-xs">{selected.checkout.reason}</p>}</> : null}
    </div>
  </SettingsScreen>;
}
