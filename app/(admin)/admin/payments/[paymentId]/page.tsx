import Image from "next/image";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  Download,
  GraduationCap,
  Hash,
  Printer,
  ShieldCheck,
  University,
  UserRound,
} from "lucide-react";

import {
  BillingInterval,
  PaymentStatus,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { AdminBackButton } from "../../_components/AdminBackButton";

export const revalidate = 120;

type PaymentDetail = NonNullable<Awaited<ReturnType<typeof getPayment>>>;

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function formatCurrency(amountInCents: number) {
  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: amountInCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amountInCents / 100);
}

function formatEnumLabel(value: string) {
  if (value === PaymentStatus.SUCCESSFUL) {
    return "Paid";
  }

  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getAvatarTone(value: string) {
  const tones = [
    "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
    "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
    "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
    "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
    "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
  ];
  const index = value
    .split("")
    .reduce((total, character) => total + character.charCodeAt(0), 0);

  return tones[index % tones.length];
}

function formatBillingCycle(interval: BillingInterval | null | undefined) {
  if (!interval) {
    return "One-time";
  }

  if (interval === BillingInterval.TERMLY) {
    return "Termly";
  }

  return formatEnumLabel(interval);
}

function formatSubscriptionStatus(
  status: SubscriptionStatus | null | undefined,
) {
  return status ? formatEnumLabel(status) : "No subscription";
}

function formatPaymentDate(payment: {
  paidAt: Date | null;
  createdAt: Date;
  status: PaymentStatus;
}) {
  if (payment.paidAt) {
    return dateTimeFormatter.format(payment.paidAt);
  }

  if (payment.status === PaymentStatus.FAILED) {
    return `Failed on ${dateTimeFormatter.format(payment.createdAt)}`;
  }

  return "Awaiting confirmation";
}

function formatBillingPeriod(
  start: Date | null | undefined,
  end: Date | null | undefined,
) {
  if (!start && !end) {
    return "Not set";
  }

  if (!start) {
    return `Ends ${dateFormatter.format(end!)}`;
  }

  if (!end) {
    return `From ${dateFormatter.format(start)}`;
  }

  return `${dateFormatter.format(start)} - ${dateFormatter.format(end)}`;
}

async function getPayment(paymentId: string) {
  const normalizedPaymentId = paymentId.trim();
  const payment = await prisma.payment.findFirst({
    where: {
      OR: [
        ...(isUuid(normalizedPaymentId)
          ? [{ id: normalizedPaymentId.toLowerCase() }]
          : []),
        { reference: { equals: normalizedPaymentId, mode: "insensitive" } },
        {
          invoice: {
            invoiceNo: { equals: normalizedPaymentId, mode: "insensitive" },
          },
        },
      ],
    },
    include: {
      invoice: true,
      plan: true,
      refunds: { orderBy: { createdAt: "desc" } },
      subscription: true,
      user: {
        include: {
          studentProfile: {
            include: {
              department: { select: { name: true } },
              faculty: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!payment) {
    return null;
  }

  const userName = formatUserName(payment.user);
  const profileImageUrls = await getLatestProfileImageUrls([payment.user.id]);
  const refundedCents = payment.refunds
    .filter((refund) => refund.status === PaymentStatus.REFUNDED)
    .reduce((total, refund) => total + refund.amountCents, 0);
  const billingCycle = formatBillingCycle(payment.plan?.interval);
  const billingPeriod = formatBillingPeriod(
    payment.subscription?.currentPeriodStart,
    payment.subscription?.currentPeriodEnd,
  );
  const renewalDate =
    payment.subscription?.canceledAt || payment.subscription?.status === SubscriptionStatus.CANCELED
      ? "Canceled"
      : payment.subscription?.currentPeriodEnd
        ? dateFormatter.format(payment.subscription.currentPeriodEnd)
        : "Not scheduled";

  return {
    amount: payment.amountCents,
    avatarTone: getAvatarTone(payment.id),
    billingCycle,
    billingPeriod,
    createdAt: dateTimeFormatter.format(payment.createdAt),
    department:
      payment.user.studentProfile?.department?.name ??
      payment.user.studentProfile?.faculty?.name ??
      "No academic profile",
    discount: 0,
    email: payment.user.email,
    fees: 0,
    id: payment.id,
    imageUrl: getResolvedProfileImageUrl({
      fallbackUrl: payment.user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: payment.user.id,
    }),
    invoice: payment.invoice?.invoiceNo ?? payment.reference,
    items: [
      {
        description:
          payment.description ?? payment.plan?.name ?? "Studora payment",
        quantity: 1,
        unitPrice: payment.amountCents,
      },
    ],
    matricNo: payment.user.studentProfile?.matricNumber ?? "Not available",
    gatewayResponse: payment.gatewayResponse ?? "Not recorded",
    method: payment.method ? formatEnumLabel(payment.method) : "Unknown",
    paidAt: payment.paidAt,
    paymentDate: formatPaymentDate(payment),
    plan: payment.plan?.name ?? "No plan",
    providerReference: payment.providerRef ?? payment.reference,
    reference: payment.reference,
    refundCount: payment.refunds.length,
    refundedCents,
    renewalDate,
    status: payment.status,
    subtotal: payment.amountCents,
    subscriptionStatus: formatSubscriptionStatus(payment.subscription?.status),
    university: "University of Lagos",
    user: userName,
    verification: payment.verifiedAt
      ? dateTimeFormatter.format(payment.verifiedAt)
      : "Not verified",
    failureReason: payment.failureReason ?? null,
  };
}

function StatusChip({ status }: { status: PaymentStatus }) {
  const tone =
    status === PaymentStatus.SUCCESSFUL
      ? "border-emerald-500/20 bg-emerald-500/14 text-emerald-200"
      : status === PaymentStatus.PENDING
        ? "border-amber-500/20 bg-amber-500/14 text-amber-200"
        : status === PaymentStatus.REFUNDED || status === PaymentStatus.CANCELED
          ? "border-slate-500/20 bg-slate-500/10 text-slate-300"
          : "border-rose-500/20 bg-rose-500/14 text-rose-200";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold ${tone}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {formatEnumLabel(status)}
    </span>
  );
}

function SubscriptionStatusChip({ status }: { status: string }) {
  const tone =
    status === "Active" || status === "Trialing"
      ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
      : status === "Past Due"
        ? "border-amber-500/18 bg-amber-500/14 text-amber-200"
        : "border-slate-500/18 bg-slate-500/10 text-slate-300";

  return (
    <span className={`rounded-full border px-2 py-0.5 text-[11px] ${tone}`}>
      {status}
    </span>
  );
}

function SummaryCard({
  title,
  icon: Icon,
  rows,
}: {
  title: string;
  icon: LucideIcon;
  rows: Array<{ label: string; value: ReactNode }>;
}) {
  return (
    <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
      <div className="flex items-center justify-between border-b border-[#1a2238] px-4 py-3.5">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-slate-100">
          {title}
        </h2>
        <Icon className="h-4 w-4 text-slate-500" />
      </div>
      <div className="divide-y divide-[#1a2238] px-4">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-3 text-[12px]"
          >
            <span className="text-slate-400">{row.label}</span>
            <span className="max-w-[58%] text-right font-medium text-slate-100">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function TransactionTile({
  icon: Icon,
  label,
  mono,
  value,
}: {
  icon: LucideIcon;
  label: string;
  mono?: boolean;
  value: string;
}) {
  return (
    <div className="flex min-w-0 gap-3 border-b border-[#1f2942] p-3.5 last:border-b-0 sm:[&:nth-child(odd)]:border-r sm:[&:nth-last-child(-n+2)]:border-b-0">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-violet-500/18 bg-violet-500/10 text-violet-300">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          {label}
        </p>
        <p
          className={`mt-1 break-words text-[12px] font-medium leading-5 text-slate-100 ${
            mono ? "font-mono text-[11px]" : ""
          }`}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

export default async function AdminPaymentDetailPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  const { paymentId } = await params;
  const payment: PaymentDetail | null = await getPayment(paymentId);

  if (!payment) {
    notFound();
  }

  const totalPaid = Math.max(0, payment.amount - payment.refundedCents);

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="space-y-2">
          <AdminBackButton
            className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
          >
            Back to payments
          </AdminBackButton>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-slate-50 sm:text-[32px]">
            Payment #{payment.invoice}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Download Receipt
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Printer size={14} />
            Print
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <CreditCard size={14} />
            Open in Paystack
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="rounded-[22px] border border-violet-500/30 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.2),transparent_28%),linear-gradient(180deg,#10172b_0%,#0d1326_100%)] p-4 shadow-[0_18px_44px_rgba(0,0,0,0.22)] sm:p-5">
          <div className="flex flex-col gap-6 border-b border-[#25314d] pb-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-violet-500/24 bg-violet-500/12 text-violet-200">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <p className="font-serif text-[32px] font-bold tracking-[-0.05em] text-slate-50">
                    Studora
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-300">
                    Payment receipt
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-violet-300">
                  Payer
                </p>
                <div className="mt-3 flex items-start gap-3">
                  {payment.imageUrl ? (
                    <Image
                      src={payment.imageUrl}
                      alt={`${payment.user} profile image`}
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                      unoptimized
                    />
                  ) : (
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${payment.avatarTone}`}
                    >
                      {initials(payment.user)}
                    </div>
                  )}
                  <div>
                    <h2 className="text-[15px] font-semibold text-slate-50">
                      {payment.user}
                    </h2>
                    <p className="mt-0.5 text-[12px] text-slate-400">
                      {payment.email}
                    </p>
                    <p className="mt-2 text-[12px] text-slate-400">
                      Matric No:{" "}
                      <span className="text-slate-200">{payment.matricNo}</span>
                    </p>
                    <p className="mt-1 text-[12px] text-slate-400">
                      University:{" "}
                      <span className="text-slate-200">{payment.university}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-left lg:text-right">
              <StatusChip status={payment.status} />
              <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Payment Reference
              </p>
              <p className="mt-2 font-mono text-[22px] font-semibold tracking-[-0.05em] text-slate-50">
                #{payment.invoice}
              </p>
            </div>
          </div>

          <div className="border-b border-[#25314d] py-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-violet-300">
                  Transaction Details
                </p>
                <p className="mt-1 text-[12px] text-slate-500">
                  Payment timeline, channel, processor reference, and billing
                  coverage.
                </p>
              </div>
              <span className="inline-flex w-fit rounded-full border border-violet-500/18 bg-violet-500/14 px-2.5 py-1 font-mono text-[10px] font-semibold text-violet-200">
                {payment.id}
              </span>
            </div>

            <div className="mt-4 overflow-hidden rounded-[16px] border border-[#1f2942] bg-[#111935]">
              <div className="grid sm:grid-cols-2">
                <TransactionTile
                  icon={CalendarDays}
                  label="Payment Date"
                  value={payment.paymentDate}
                />
                <TransactionTile
                  icon={CreditCard}
                  label="Payment Method"
                  value={payment.method}
                />
                <TransactionTile
                  icon={Hash}
                  label="Provider Reference"
                  mono
                  value={payment.providerReference}
                />
                <TransactionTile
                  icon={CalendarDays}
                  label="Billing Period"
                  value={payment.billingPeriod}
                />
              </div>
            </div>
          </div>

          <div className="py-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-violet-300">
              Items
            </p>
            <div className="mt-3 overflow-hidden rounded-[14px] border border-[#1f2942] bg-[#111935]">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-[#25314d]">
                    <th className="px-3 py-3 text-left text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Description
                    </th>
                    <th className="px-3 py-3 text-center text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Qty
                    </th>
                    <th className="px-3 py-3 text-right text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Unit Price
                    </th>
                    <th className="px-3 py-3 text-right text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {payment.items.map((item) => (
                    <tr key={item.description} className="border-b border-[#1f2942]">
                      <td className="px-3 py-3 text-[12px] font-medium text-slate-100">
                        {item.description}
                      </td>
                      <td className="px-3 py-3 text-center text-[12px] text-slate-300">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-3 text-right text-[12px] text-slate-300">
                        N{formatCurrency(item.unitPrice)}
                      </td>
                      <td className="px-3 py-3 text-right text-[12px] text-slate-100">
                        N{formatCurrency(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="ml-auto max-w-sm space-y-2 border-t border-[#25314d] pt-4">
            {[
              ["Subtotal", payment.subtotal],
              ["Refunded", -payment.refundedCents],
              ["Fees", payment.fees],
            ].map(([label, amount]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-6 text-[13px]"
              >
                <span className="text-slate-400">{label}</span>
                <span
                  className={`font-semibold ${
                    Number(amount) < 0 ? "text-emerald-300" : "text-slate-100"
                  }`}
                >
                  {Number(amount) < 0 ? "- " : ""}
                  N{formatCurrency(Math.abs(Number(amount)))}
                </span>
              </div>
            ))}
            <div className="mt-3 flex items-center justify-between gap-6 border-t border-[#25314d] pt-4">
              <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-violet-300">
                Total Paid
              </span>
              <span className="text-[24px] font-semibold tracking-[-0.04em] text-slate-50">
                N{formatCurrency(totalPaid)}
              </span>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <SummaryCard
            title="Payment Summary"
            icon={CreditCard}
            rows={[
              { label: "Status", value: <StatusChip status={payment.status} /> },
              { label: "Amount", value: `N${formatCurrency(payment.amount)}` },
              { label: "Plan", value: payment.plan },
              { label: "Billing Cycle", value: payment.billingCycle },
              { label: "Created At", value: payment.createdAt },
              { label: "Verified At", value: payment.verification },
            ]}
          />

          <SummaryCard
            title="Paystack"
            icon={CreditCard}
            rows={[
              { label: "Reference", value: payment.reference },
              { label: "Provider Ref", value: payment.providerReference },
              { label: "Gateway", value: payment.gatewayResponse },
              ...(payment.failureReason
                ? [{ label: "Failure", value: payment.failureReason }]
                : []),
            ]}
          />

          <SummaryCard
            title="Subscription"
            icon={CalendarDays}
            rows={[
              { label: "Current Plan", value: payment.plan },
              {
                label: "Status",
                value: <SubscriptionStatusChip status={payment.subscriptionStatus} />,
              },
              { label: "Renewal Date", value: payment.renewalDate },
              { label: "Billing Cycle", value: payment.billingCycle },
              { label: "Refunds", value: payment.refundCount },
            ]}
          />

          <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
            <div className="mb-3 flex items-center justify-between border-b border-[#1a2238] pb-3">
              <h2 className="text-[12px] font-bold uppercase tracking-[0.04em] text-slate-100">
                Customer
              </h2>
              <UserRound className="h-4 w-4 text-slate-500" />
            </div>
            <div className="flex items-start gap-3">
              {payment.imageUrl ? (
                <Image
                  src={payment.imageUrl}
                  alt={`${payment.user} profile image`}
                  width={64}
                  height={64}
                  className="h-16 w-16 shrink-0 rounded-full object-cover ring-1 ring-white/10"
                  unoptimized
                />
              ) : (
                <div
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[16px] font-semibold ${payment.avatarTone}`}
                >
                  {initials(payment.user)}
                </div>
              )}
              <div className="min-w-0">
                <h3 className="truncate text-[16px] font-semibold text-slate-50">
                  {payment.user}
                </h3>
                <p className="truncate text-[12px] text-slate-400">{payment.email}</p>
                <span className="mt-3 inline-flex rounded-[8px] border border-violet-500/18 bg-violet-500/14 px-2.5 py-1 font-mono text-[11px] text-violet-200">
                  {payment.matricNo}
                </span>
              </div>
            </div>
            <div className="mt-4 space-y-3 text-[12px] text-slate-400">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-slate-500" />
                {payment.department}
              </div>
              <div className="flex items-center gap-2">
                <University className="h-4 w-4 text-slate-500" />
                {payment.university}
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}


