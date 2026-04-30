"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Banknote,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  MoreVertical,
  ReceiptText,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

function formatCurrency(
  amountInCents: number,
  options?: Intl.NumberFormatOptions,
) {
  const amount = amountInCents / 100;

  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: amountInCents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
    ...options,
  }).format(amount);
}

const stats = [
  {
    label: "Gross Revenue",
    amount: 482000000,
    compact: true,
    delta: "18.4%",
    up: true,
    sub: "this month",
    icon: Banknote,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Paid Users",
    value: "3,428",
    delta: "9.6%",
    up: true,
    sub: "active payers",
    icon: Users,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
  {
    label: "Subscriptions",
    value: "2,186",
    delta: "12.2%",
    up: true,
    sub: "recurring plans",
    icon: WalletCards,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Failed Payments",
    value: "37",
    delta: "3.1%",
    up: false,
    sub: "needs follow-up",
    icon: AlertCircle,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
  {
    label: "Refunds",
    amount: 12600000,
    compact: true,
    delta: "1.8%",
    up: false,
    sub: "processed",
    icon: RefreshCw,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
] as const;

const revenueCards = [
  {
    label: "Net Revenue",
    amount: 446000000,
    compact: true,
    caption: "After fees and refunds",
    tone: "border-emerald-500/18 bg-emerald-500/10 text-emerald-200",
  },
  {
    label: "Avg. Revenue Per User",
    amount: 140600,
    compact: false,
    caption: "Across paid users",
    tone: "border-violet-500/18 bg-violet-500/10 text-violet-200",
  },
  {
    label: "Pending Settlement",
    amount: 74200000,
    compact: true,
    caption: "Expected in 2 business days",
    tone: "border-blue-500/18 bg-blue-500/10 text-blue-200",
  },
] as const;

const payments = [
  {
    id: "PAY-1048",
    invoice: "INV-2026-1048",
    user: "Dominic Okafor",
    email: "dominic.okafor@student.edu.ng",
    plan: "Pro Monthly",
    amount: 250000,
    method: "Card",
    date: "Apr 30, 2026",
    status: "Paid",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    planTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    avatarTone: "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
  },
  {
    id: "PAY-1047",
    invoice: "INV-2026-1047",
    user: "Sarah Johnson",
    email: "sjohnson@student.edu.ng",
    plan: "Semester Pass",
    amount: 800000,
    method: "Transfer",
    date: "Apr 30, 2026",
    status: "Paid",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    planTone: "border-blue-500/18 bg-blue-500/14 text-blue-200",
    avatarTone: "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  },
  {
    id: "PAY-1046",
    invoice: "INV-2026-1046",
    user: "Dr. Michael Chen",
    email: "m.chen@university.edu.ng",
    plan: "Lecturer Pro",
    amount: 1200000,
    method: "Card",
    date: "Apr 29, 2026",
    status: "Pending",
    statusTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    planTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    avatarTone: "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
  },
  {
    id: "PAY-1045",
    invoice: "INV-2026-1045",
    user: "Emily Davis",
    email: "edavis@student.edu.ng",
    plan: "Pro Monthly",
    amount: 250000,
    method: "USSD",
    date: "Apr 29, 2026",
    status: "Failed",
    statusTone: "border-rose-500/18 bg-rose-500/14 text-rose-200",
    planTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    avatarTone: "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
  },
  {
    id: "PAY-1044",
    invoice: "INV-2026-1044",
    user: "Prof. Alex Thompson",
    email: "a.thompson@university.edu.ng",
    plan: "Team Plan",
    amount: 3500000,
    method: "Transfer",
    date: "Apr 28, 2026",
    status: "Paid",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    planTone: "border-sky-500/18 bg-sky-500/14 text-sky-200",
    avatarTone: "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
  },
  {
    id: "PAY-1043",
    invoice: "INV-2026-1043",
    user: "Lisa Wang",
    email: "lisa.wang@university.edu.ng",
    plan: "Pro Annual",
    amount: 2400000,
    method: "Card",
    date: "Apr 27, 2026",
    status: "Refunded",
    statusTone: "border-slate-500/18 bg-slate-500/10 text-slate-300",
    planTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    avatarTone: "bg-[linear-gradient(135deg,#fde68a,#60a5fa)] text-slate-900",
  },
  {
    id: "PAY-1042",
    invoice: "INV-2026-1042",
    user: "James Wilson",
    email: "james.wilson@student.edu.ng",
    plan: "Semester Pass",
    amount: 800000,
    method: "Card",
    date: "Apr 26, 2026",
    status: "Paid",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    planTone: "border-blue-500/18 bg-blue-500/14 text-blue-200",
    avatarTone: "bg-[linear-gradient(135deg,#e2e8f0,#f59e0b)] text-slate-900",
  },
  {
    id: "PAY-1041",
    invoice: "INV-2026-1041",
    user: "Dr. Fatima Ali",
    email: "f.ali@university.edu.ng",
    plan: "Lecturer Pro",
    amount: 1200000,
    method: "Transfer",
    date: "Apr 25, 2026",
    status: "Paid",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    planTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    avatarTone: "bg-[linear-gradient(135deg,#fbcfe8,#93c5fd)] text-slate-900",
  },
] as const;

function paymentHref(id: string) {
  return `/admin/payments/${id.toLowerCase()}`;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

export default function AdminPaymentsPage() {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Payments
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Track user payments, subscriptions, refunds, and failed charges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Payments
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600">
            <ReceiptText size={14} />
            Create Invoice
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {"amount" in stat ? (
                    <>
                      N
                      {formatCurrency(
                        stat.amount,
                        stat.compact
                          ? { notation: "compact", maximumFractionDigits: 2 }
                          : undefined,
                      )}
                    </>
                  ) : (
                    stat.value
                  )}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                    stat.up
                      ? "bg-emerald-500/10 text-emerald-300"
                      : "bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {stat.up ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
                  {stat.delta}
                </span>
              </div>

              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        {revenueCards.map((card) => (
          <article
            key={card.label}
            className="rounded-[16px] border border-[#1c2740] bg-[#0d1326] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.16)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  {card.label}
                </p>
                <h2 className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.05em] text-slate-50">
                  N
                  {formatCurrency(
                    card.amount,
                    card.compact
                      ? { notation: "compact", maximumFractionDigits: 2 }
                      : undefined,
                  )}
                </h2>
                <p className="mt-2 text-[12px] text-slate-500">{card.caption}</p>
              </div>
              <span
                className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${card.tone}`}
              >
                Live
              </span>
            </div>
          </article>
        ))}
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
              <Search size={15} className="shrink-0 text-slate-500" />
              <input
                placeholder="Search user, email, payment ID..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <SelectFilter label="All Status" />
              <SelectFilter label="All Plans" />
              <SelectFilter label="All Methods" />
              <SelectFilter label="This Month" />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[30%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  User
                </th>
                <th className="w-[15%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Plan
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Amount
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Method
                </th>
                <th className="w-[12%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Date
                </th>
                <th className="w-[8%] border-b border-[#1a2238] py-3 pl-6 pr-5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr
                  key={payment.id}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${payment.avatarTone}`}
                      >
                        {initials(payment.user)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[12.5px] font-medium text-slate-100">
                          {payment.user}
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {payment.email}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${payment.planTone}`}
                    >
                      {payment.plan}
                    </span>
                  </td>

                  <td className="px-3 py-3.5 font-mono text-[12px] font-semibold text-slate-200">
                    N{formatCurrency(payment.amount)}
                  </td>

                  <td className="px-3 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                      <CreditCard size={12} className="text-slate-600" />
                      {payment.method}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${payment.statusTone}`}
                    >
                      {payment.status}
                    </span>
                  </td>

                  <td className="px-3 py-3.5 font-mono text-[11px] text-slate-500">
                    {payment.date}
                  </td>

                  <td className="py-3.5 pl-6 pr-5">
                    <div className="flex justify-end">
                      <div
                        className="relative"
                        ref={openMenuId === payment.id ? menuRef : null}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === payment.id ? null : payment.id,
                            )
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                          aria-label={`Open actions for ${payment.id}`}
                          aria-expanded={openMenuId === payment.id}
                        >
                          <MoreVertical size={12.5} />
                        </button>

                        {openMenuId === payment.id ? (
                          <div className="absolute right-0 top-9 z-50 w-48 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                            <Link
                              href={paymentHref(payment.id)}
                              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                            >
                              View payment
                            </Link>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Download receipt
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Retry payment
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10">
                              Issue refund
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1">
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronLeft size={14} />
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]">
            1
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            2
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
