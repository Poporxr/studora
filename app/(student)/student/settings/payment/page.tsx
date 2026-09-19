import { notFound } from "next/navigation";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { billingPaymentSelect } from "@/lib/billing-payment-data";
import { SettingsScreen, settingsSurface } from "../_components/settings-screen";
import { BillingStatus, billingAmount, billingDate } from "../_components/billing-ui";
import { PaymentActions } from "./payment-actions";
export const dynamic = "force-dynamic";
export default async function PaymentPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const user = await requireStudentUser();
  const reference = (await searchParams).reference;
  if (!reference || reference.length > 200) notFound();
  const payment = await prisma.payment.findFirst({ where: { reference, userId: user.id }, select: billingPaymentSelect });
  if (!payment) notFound();
  const rows = [["Date", billingDate(payment.paidAt ?? payment.createdAt)], ["Provider", payment.provider === "APPLE" ? "App Store" : payment.provider === "GOOGLE" ? "Google Play" : payment.provider ?? "Studora"], ["Payment method", payment.channel ?? payment.method ?? "Not available"], ...(payment.invoice ? [["Invoice", payment.invoice.invoiceNo]] : [])];
  return <SettingsScreen title="Payment overview" back="/student/settings/billing">
    <div className="pb-2 pt-3"><BillingStatus status={payment.status} /><h2 className="mt-3 text-[32px] font-bold">{payment.amountKnown === false ? "Amount unavailable" : billingAmount(payment.amountCents, payment.currency)}</h2><p className="mt-2 text-[15px] text-[var(--student-text-muted)]">{payment.plan?.name ?? "Studora payment"}</p></div>
    <dl className={settingsSurface}>{rows.map(([label, value]) => <div key={label} className="flex items-start justify-between gap-4 py-2 text-sm"><dt className="text-[var(--student-text-muted)]">{label}</dt><dd className="min-w-0 break-words text-right font-semibold">{value}</dd></div>)}</dl>
    <div className={settingsSurface}><h3 className="text-xs font-semibold text-[var(--student-text-muted)]">PAYMENT REFERENCE</h3><p className="mt-3 select-all break-all text-sm leading-6">{reference}</p></div>
    {payment.status === "PENDING" ? <p className="text-sm leading-5 text-[var(--student-text-muted)]">This payment is awaiting confirmation. Check its status before starting another checkout.</p> : payment.failureReason ? <p className="text-sm">{payment.failureReason}</p> : payment.status === "REFUNDED" ? <p className="text-sm">This payment was refunded.</p> : null}
    <PaymentActions reference={reference} pending={payment.status === "PENDING"} receipt={payment.invoice?.pdfUrl} />
    {!payment.invoice?.pdfUrl && payment.status === "SUCCESSFUL" && <p className="text-center text-xs text-[var(--student-text-muted)]">A PDF receipt isn't available. Use this reference if you contact support.</p>}
  </SettingsScreen>;
}
