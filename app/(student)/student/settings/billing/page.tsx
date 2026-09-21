import Link from "next/link";
import { ChevronRight, ReceiptText } from "lucide-react";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentBillingData, toMobileBillingPayload } from "@/lib/student-billing-data";
import { manageSubscription, startCheckout } from "@/app/billing/actions";
import { CurrentPlanSummary, BillingStatus, billingAmount, billingDate } from "../_components/billing-ui";
import { SettingsScreen, settingsSurface, settingsButton } from "../_components/settings-screen";
import { CheckoutSubmitButton } from "../subscription/checkout-submit-button";
import { RefreshSettings } from "../_components/refresh-settings";
export const dynamic = "force-dynamic";
export default async function StudentBillingPage({ searchParams }: { searchParams: Promise<{ managementError?: string; checkoutError?: string; before?: string }> }) {
  const user = await requireStudentUser();
  const params = await searchParams;
  const data = toMobileBillingPayload(await getStudentBillingData(user.id));
  const restart = data.plans.find(plan => plan.slug === data.restartPlanSlug && plan.checkout.allowed);
  const managedSubscription = data.billingSubscriptions.length === 1 && data.billingSubscriptions[0].canManage ? data.billingSubscriptions[0] : null;
  return <SettingsScreen title="Billing" action={<RefreshSettings />} footer={data.pendingPayment ? <Link className={settingsButton} href={`/student/settings/payment?reference=${encodeURIComponent(data.pendingPayment.reference)}`}>Check pending payment</Link> : managedSubscription ? <form action={manageSubscription}><input type="hidden" name="subscriptionId" value={managedSubscription.id} /><CheckoutSubmitButton label="Manage current subscription" /></form> : null}>
    {(params.managementError || params.checkoutError) && <p role="alert" className="rounded-2xl bg-amber-500/10 p-4 text-sm">{params.managementError ? "Couldn't open subscription management. Try again or contact support." : "Couldn't start checkout. Check your payment status before trying again."}</p>}
    <CurrentPlanSummary data={data} showLink />
    {restart && <div className={settingsSurface}><h2 className="font-bold">Renew {restart.name}</h2><p className="my-3 text-sm leading-5 text-[var(--student-text-muted)]">Pay {billingAmount(restart.priceCents, restart.currency)} through Paystack. This stops the old renewal schedule and ends its grace access. A new paid period starts after payment is verified.</p><form action={startCheckout.bind(null, restart.slug, "/student/settings/billing")}><CheckoutSubmitButton label={`Renew ${restart.name}`} /></form></div>}
    {data.billingSubscriptions.length > 1 && <p role="alert" className="text-sm text-amber-600">You have overlapping subscriptions. Stop unwanted renewals below. Contact support if you were charged twice.</p>}
    {data.billingSubscriptions.map(subscription => <div key={subscription.id} className={settingsSurface}>
      <h2 className="text-[15px] font-bold">{subscription.name} · {subscription.provider === "APPLE" ? "App Store" : subscription.provider === "GOOGLE" ? "Google Play" : subscription.provider ?? "Studora"}</h2><BillingStatus status={subscription.state} />
      <p className="my-3 text-sm leading-5 text-[var(--student-text-muted)]">{subscription.state === "past_due" ? "Payment is overdue. Updating payment details does not pay for a new period. " : subscription.state === "ending" ? `Renewal is off. Paid access ends ${billingDate(subscription.accessUntil)}. ` : ""}Manage renewal and payment details with your payment provider.</p>
      {subscription.canManage ? (!managedSubscription || data.pendingPayment) && <form action={manageSubscription}><input type="hidden" name="subscriptionId" value={subscription.id} /><CheckoutSubmitButton label={subscription.provider === "PAYSTACK" ? "Payment details & cancellation" : "Open subscription management"} /></form> : <Link href="/student/settings/help" className={settingsButton}>Contact support</Link>}
    </div>)}
    {data.checkoutReservation && <div className={settingsSurface}><p className="mb-3 text-sm">Store checkout is awaiting confirmation. Open the mobile app to restore and check purchases. Do not purchase again until this is resolved.</p><Link href="/student/settings/help" className="text-sm underline">Contact support</Link></div>}
    <div className="pt-3"><h2 className="text-xl font-bold">Payment history</h2><p className="mt-1 text-[13px] text-[var(--student-text-muted)]">Open a payment to view its status and details.</p></div>
    {data.recentPayments.length ? <div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)]">{data.recentPayments.map(payment => <Link key={payment.id} href={`/student/settings/payment?reference=${encodeURIComponent(payment.reference)}`} className="block p-4 hover:bg-[var(--student-surface-alt)]"><div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)]"><ReceiptText size={18} /></span><div className="min-w-0 flex-1"><h3 className="text-[15px] font-semibold">{payment.plan?.name ?? "Studora payment"}</h3><p className="mt-1 text-xs text-[var(--student-text-muted)]">{billingDate(payment.paidAt ?? payment.createdAt)}</p></div><ChevronRight size={17} /></div><div className="ml-[52px] mt-3 flex flex-wrap items-center justify-between gap-2"><strong className="text-[15px]">{payment.amountKnown === false ? "Amount unavailable" : billingAmount(payment.amountCents, payment.currency)}</strong><BillingStatus status={payment.status} /></div></Link>)}</div> : <div className={settingsSurface}><h3 className="font-semibold">No payments yet</h3><p className="mt-2 text-sm text-[var(--student-text-muted)]">Your payment history will appear here after checkout.</p></div>}
  </SettingsScreen>;
}
