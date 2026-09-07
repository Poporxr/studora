import { PaymentRecheck } from "./payment-recheck";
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
      message: "Your Studora plan is now active.",
    };
  }

  try {
    const result = await completePaystackSubscriptionPayment(reference);

    if (result.status === "success" || result.status === "already_successful") {
      return {
        kind: "success" as const,
        message: "Your Studora plan is now active.",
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
    <main className="flex min-h-dvh items-center justify-center bg-[var(--student-app-bg)] px-5 py-12">
      <section className="w-full max-w-xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--student-surface-alt)] shadow-[var(--student-shadow)]">
          {icon}
        </div>
        <h1 className="mt-6 text-[28px] font-semibold leading-tight tracking-tight text-[var(--student-text)] sm:text-[36px]">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-7 text-[var(--student-text-muted)]">
          {state.message}
        </p>
        {state.kind === "processing" ? <PaymentRecheck /> : null}
        <Link
          href="/student/settings/subscription"
          className="mt-8 inline-flex items-center justify-center rounded-[14px] bg-[var(--student-accent)] px-5 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
        >
          Open subscription
        </Link>
      </section>
    </main>
  );
}
