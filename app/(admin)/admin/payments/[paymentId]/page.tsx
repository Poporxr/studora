import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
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

type PaymentStatus = "Paid" | "Pending" | "Failed" | "Refunded";

type PaymentItem = {
  description: string;
  quantity: number;
  unitPrice: number;
};

type PaymentDetail = {
  id: string;
  invoice: string;
  paystackReference: string;
  user: string;
  email: string;
  matricNo: string;
  university: string;
  department: string;
  plan: string;
  amount: number;
  subtotal: number;
  discount: number;
  fees: number;
  method: string;
  cardLast4?: string;
  createdAt: string;
  paymentDate: string;
  billingCycle: string;
  billingPeriod: string;
  renewalDate: string;
  subscriptionStatus: "Active" | "Past Due" | "Canceled";
  status: PaymentStatus;
  items: PaymentItem[];
  avatarTone: string;
};

const payments: PaymentDetail[] = [
  {
    id: "PAY-1048",
    invoice: "INV-2026-1048",
    paystackReference: "psk_live_8m9qxt7s2d8l3p4",
    user: "Dominic Okafor",
    email: "dominic.okafor@student.edu.ng",
    matricNo: "BSU/23/CSC/1048",
    university: "Benue State University",
    department: "Computer Science",
    plan: "Pro Monthly",
    amount: 250000,
    subtotal: 250000,
    discount: 0,
    fees: 0,
    method: "Card",
    cardLast4: "4242",
    createdAt: "Apr 30, 2026 - 09:18 AM",
    paymentDate: "Apr 30, 2026 - 09:18 AM",
    billingCycle: "Monthly",
    billingPeriod: "Apr 30, 2026 - May 30, 2026",
    renewalDate: "May 30, 2026",
    subscriptionStatus: "Active",
    status: "Paid",
    items: [{ description: "Studora Pro Monthly", quantity: 1, unitPrice: 250000 }],
    avatarTone: "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
  },
  {
    id: "PAY-1047",
    invoice: "INV-2026-1047",
    paystackReference: "psk_live_4n2hss92kpl0a1z",
    user: "Sarah Johnson",
    email: "sjohnson@student.edu.ng",
    matricNo: "BSU/23/MAT/1047",
    university: "Benue State University",
    department: "Mathematics",
    plan: "Semester Pass",
    amount: 800000,
    subtotal: 800000,
    discount: 0,
    fees: 0,
    method: "Transfer",
    createdAt: "Apr 30, 2026 - 08:42 AM",
    paymentDate: "Apr 30, 2026 - 08:45 AM",
    billingCycle: "Semester",
    billingPeriod: "Apr 30, 2026 - Sep 30, 2026",
    renewalDate: "Sep 30, 2026",
    subscriptionStatus: "Active",
    status: "Paid",
    items: [{ description: "Studora Semester Pass", quantity: 1, unitPrice: 800000 }],
    avatarTone: "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  },
  {
    id: "PAY-1046",
    invoice: "INV-2026-1046",
    paystackReference: "psk_live_9acmq10rx65pe2t",
    user: "Dr. Michael Chen",
    email: "m.chen@university.edu.ng",
    matricNo: "STAFF/PHY/1046",
    university: "Benue State University",
    department: "Physics",
    plan: "Lecturer Pro",
    amount: 1200000,
    subtotal: 1200000,
    discount: 0,
    fees: 0,
    method: "Card",
    cardLast4: "9182",
    createdAt: "Apr 29, 2026 - 04:33 PM",
    paymentDate: "Awaiting confirmation",
    billingCycle: "Monthly",
    billingPeriod: "Apr 29, 2026 - May 29, 2026",
    renewalDate: "May 29, 2026",
    subscriptionStatus: "Past Due",
    status: "Pending",
    items: [{ description: "Lecturer Pro Plan", quantity: 1, unitPrice: 1200000 }],
    avatarTone: "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
  },
  {
    id: "PAY-1045",
    invoice: "INV-2026-1045",
    paystackReference: "psk_live_failed_1045",
    user: "Emily Davis",
    email: "edavis@student.edu.ng",
    matricNo: "BSU/23/CSC/1045",
    university: "Benue State University",
    department: "Computer Science",
    plan: "Pro Monthly",
    amount: 250000,
    subtotal: 250000,
    discount: 0,
    fees: 0,
    method: "USSD",
    createdAt: "Apr 29, 2026 - 01:14 PM",
    paymentDate: "Failed on Apr 29, 2026",
    billingCycle: "Monthly",
    billingPeriod: "Apr 29, 2026 - May 29, 2026",
    renewalDate: "Retry required",
    subscriptionStatus: "Past Due",
    status: "Failed",
    items: [{ description: "Studora Pro Monthly", quantity: 1, unitPrice: 250000 }],
    avatarTone: "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
  },
  {
    id: "PAY-1044",
    invoice: "INV-2026-1044",
    paystackReference: "psk_live_team_1044x",
    user: "Prof. Alex Thompson",
    email: "a.thompson@university.edu.ng",
    matricNo: "STAFF/CHM/1044",
    university: "Benue State University",
    department: "Chemistry",
    plan: "Team Plan",
    amount: 3500000,
    subtotal: 3800000,
    discount: 300000,
    fees: 0,
    method: "Transfer",
    createdAt: "Apr 28, 2026 - 11:22 AM",
    paymentDate: "Apr 28, 2026 - 11:48 AM",
    billingCycle: "Monthly",
    billingPeriod: "Apr 28, 2026 - May 28, 2026",
    renewalDate: "May 28, 2026",
    subscriptionStatus: "Active",
    status: "Paid",
    items: [
      { description: "Studora Team Plan", quantity: 1, unitPrice: 3000000 },
      { description: "Extra Lecturer Seats", quantity: 2, unitPrice: 400000 },
    ],
    avatarTone: "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
  },
  {
    id: "PAY-1043",
    invoice: "INV-2026-1043",
    paystackReference: "psk_live_refunded_1043",
    user: "Lisa Wang",
    email: "lisa.wang@university.edu.ng",
    matricNo: "STAFF/MAT/1043",
    university: "Benue State University",
    department: "Mathematics",
    plan: "Pro Annual",
    amount: 2400000,
    subtotal: 2400000,
    discount: 0,
    fees: 0,
    method: "Card",
    cardLast4: "2201",
    createdAt: "Apr 27, 2026 - 02:51 PM",
    paymentDate: "Refunded on Apr 28, 2026",
    billingCycle: "Annually",
    billingPeriod: "Apr 27, 2026 - Apr 27, 2027",
    renewalDate: "Canceled",
    subscriptionStatus: "Canceled",
    status: "Refunded",
    items: [{ description: "Studora Pro Annual", quantity: 1, unitPrice: 2400000 }],
    avatarTone: "bg-[linear-gradient(135deg,#fde68a,#60a5fa)] text-slate-900",
  },
];

function normalizePaymentId(value: string) {
  return value.toLowerCase();
}

function getPayment(paymentId: string) {
  const normalizedPaymentId = normalizePaymentId(paymentId);

  return (
    payments.find(
      (payment) => normalizePaymentId(payment.id) === normalizedPaymentId,
    ) ?? null
  );
}

function formatCurrency(amountInCents: number) {
  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: amountInCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amountInCents / 100);
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function StatusChip({ status }: { status: PaymentStatus }) {
  const tone =
    status === "Paid"
      ? "border-emerald-500/20 bg-emerald-500/14 text-emerald-200"
      : status === "Pending"
        ? "border-amber-500/20 bg-amber-500/14 text-amber-200"
        : status === "Refunded"
          ? "border-slate-500/20 bg-slate-500/10 text-slate-300"
          : "border-rose-500/20 bg-rose-500/14 text-rose-200";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold ${tone}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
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

export default async function AdminPaymentDetailPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  const { paymentId } = await params;
  const payment = getPayment(paymentId);

  if (!payment) {
    notFound();
  }

  const methodLabel = payment.cardLast4
    ? `${payment.method} (Visa ending ${payment.cardLast4})`
    : payment.method;

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="space-y-2">
          <Link
            href="/admin/payments"
            className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to payments
          </Link>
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
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${payment.avatarTone}`}
                  >
                    {initials(payment.user)}
                  </div>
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
                {[
                  {
                    icon: CalendarDays,
                    label: "Payment Date",
                    value: payment.paymentDate,
                  },
                  {
                    icon: CreditCard,
                    label: "Payment Method",
                    value: methodLabel,
                  },
                  {
                    icon: Hash,
                    label: "Paystack Reference",
                    value: payment.paystackReference,
                    mono: true,
                  },
                  {
                    icon: CalendarDays,
                    label: "Billing Period",
                    value: payment.billingPeriod,
                  },
                ].map((detail) => {
                  const Icon = detail.icon;

                  return (
                    <div
                      key={detail.label}
                      className="flex min-w-0 gap-3 border-b border-[#1f2942] p-3.5 last:border-b-0 sm:[&:nth-child(odd)]:border-r sm:[&:nth-last-child(-n+2)]:border-b-0"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-violet-500/18 bg-violet-500/10 text-violet-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          {detail.label}
                        </p>
                        <p
                          className={`mt-1 break-words text-[12px] font-medium leading-5 text-slate-100 ${
                            detail.mono ? "font-mono text-[11px]" : ""
                          }`}
                        >
                          {detail.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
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
                    <th className="px-3 py-3 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Description
                    </th>
                    <th className="px-3 py-3 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Qty
                    </th>
                    <th className="px-3 py-3 text-right font-mono text-[10px] uppercase tracking-[0.08em] text-slate-500">
                      Unit Price
                    </th>
                    <th className="px-3 py-3 text-right font-mono text-[10px] uppercase tracking-[0.08em] text-slate-500">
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
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-slate-300">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[12px] text-slate-300">
                        N{formatCurrency(item.unitPrice)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[12px] text-slate-100">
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
              ["Discount", -payment.discount],
              ["Fees", payment.fees],
            ].map(([label, amount]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-6 text-[13px]"
              >
                <span className="text-slate-400">{label}</span>
                <span
                  className={`font-mono ${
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
              <span className="font-mono text-[24px] font-semibold tracking-[-0.04em] text-slate-50">
                N{formatCurrency(payment.amount)}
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
            ]}
          />

          <SummaryCard
            title="Subscription"
            icon={CalendarDays}
            rows={[
              { label: "Current Plan", value: payment.plan },
              {
                label: "Status",
                value: (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] ${
                      payment.subscriptionStatus === "Active"
                        ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
                        : payment.subscriptionStatus === "Past Due"
                          ? "border-amber-500/18 bg-amber-500/14 text-amber-200"
                          : "border-slate-500/18 bg-slate-500/10 text-slate-300"
                    }`}
                  >
                    {payment.subscriptionStatus}
                  </span>
                ),
              },
              { label: "Renewal Date", value: payment.renewalDate },
              { label: "Billing Cycle", value: payment.billingCycle },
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
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-[16px] font-semibold ${payment.avatarTone}`}
              >
                {initials(payment.user)}
              </div>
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
