import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";

import { requireStudentUser } from "@/lib/auth/current-user";
import { completePaystackSubscriptionPayment } from "@/lib/paystack-finalize";
import prisma from "@/lib/prisma";

async function getCallbackState(reference: string | undefined, userId: string) {
  if (!reference) {
    return { kind: "failed" as const, message: "No payment reference was provided." };
  }

  const payment = await prisma.payment.findUnique({
    where: { reference },
    select: { status: true, userId: true },
  });

  if (!payment || payment.userId !== userId) {
    return { kind: "failed" as const, message: "We couldn't find that payment." };
  }

  if (payment.status === "SUCCESSFUL") {
    return {
      kind: "success" as const,
      message: "Your Sage plan is now active.",
    };
  }

  try {
    const result = await completePaystackSubscriptionPayment(reference);

    if (result.status === "success" || result.status === "already_successful") {
      return {
        kind: "success" as const,
        message: "Your Sage plan is now active.",
      };
    }

    if (result.status === "pending") {
      return {
        kind: "processing" as const,
        message: "We're confirming your payment. This usually takes a few seconds.",
      };
    }

    return {
      kind: "failed" as const,
      message: result.reason,
    };
  } catch {
    return {
      kind: "processing" as const,
      message: "We're confirming your payment. This usually takes a few seconds.",
    };
  }
}

export default async function BillingCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string | string[]; trxref?: string | string[] }>;
}) {
  const user = await requireStudentUser();
  const query = await searchParams;
  const referenceParam = query.reference ?? query.trxref;
  const reference = Array.isArray(referenceParam) ? referenceParam[0] : referenceParam;
  const state = await getCallbackState(reference, user.id);

  const icon =
    state.kind === "success" ? (
      <CheckCircle2 className="h-10 w-10 text-emerald-500" strokeWidth={2} />
    ) : state.kind === "processing" ? (
      <Clock className="h-10 w-10 text-amber-500" strokeWidth={2} />
    ) : (
      <XCircle className="h-10 w-10 text-rose-500" strokeWidth={2} />
    );

  const title =
    state.kind === "success"
      ? "Payment successful"
      : state.kind === "processing"
        ? "Confirming your payment"
        : "Payment not completed";

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--student-app-bg)] px-4">
      <div className="w-full max-w-sm rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] p-8 text-center shadow-[var(--student-shadow-lg)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--student-surface-alt)]">
          {icon}
        </div>
        <h1 className="mt-5 text-lg font-bold text-[var(--student-text)]">{title}</h1>
        <p className="mt-2 text-[14px] leading-6 text-[var(--student-text-muted)]">
          {state.message}
        </p>
        <Link
          href="/student/home"
          className="mt-6 inline-flex w-full items-center justify-center rounded-[12px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
        >
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
