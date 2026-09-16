import {
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
  SubscriptionStatus,
  UpdateType,
} from "@/app/generated/prisma/client";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { sendSubscriptionPaymentEmail } from "@/lib/email/send-subscription-payment-email";
import { fetchSubscription, verifyTransaction, type PaystackTransaction as VerifiedPaystackTransaction } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { billingPeriodEnd } from "@/lib/billing-period";
import { createStudentNotification } from "@/lib/student-notification-delivery";

export type PaystackFinalizeResult =
  | { status: "success"; paymentId: string; subscriptionId: string }
  | { status: "already_successful"; paymentId: string; subscriptionId: string | null }
  | { status: "pending"; paymentId: string; reason: string }
  | { status: "failed"; paymentId?: string; reason: string };


function getTransactionPlanCode(transaction: VerifiedPaystackTransaction) {
  if (typeof transaction.plan === "string") {
    return transaction.plan;
  }

  return transaction.plan?.plan_code ?? transaction.plan_object?.plan_code ?? null;
}

function getTransactionUserId(transaction: VerifiedPaystackTransaction) {
  const metadata = transaction.metadata;
  return typeof metadata?.userId === "string" ? metadata.userId : null;
}

function getPaymentMethod(channel: string | null | undefined): PaymentMethod | undefined {
  if (!channel) return undefined;

  const normalized = channel.toLowerCase();
  if (normalized.includes("card")) return PaymentMethod.CARD;
  if (normalized.includes("bank")) return PaymentMethod.BANK_TRANSFER;
  if (normalized.includes("ussd")) return PaymentMethod.USSD;

  return PaymentMethod.OTHER;
}

function getFailureStatus(status: string) {
  if (status === "failed" || status === "abandoned" || status === "reversed") {
    return PaymentStatus.FAILED;
  }

  return PaymentStatus.PENDING;
}

function getProviderRef(transaction: VerifiedPaystackTransaction) {
  return transaction.id == null ? null : String(transaction.id);
}

async function markPaymentFromUnsuccessfulVerification({
  paymentId,
  reason,
  transaction,
}: {
  paymentId: string;
  reason: string;
  transaction: VerifiedPaystackTransaction;
}) {
  const nextStatus = getFailureStatus(transaction.status);

  await prisma.payment.updateMany({
    where: { id: paymentId, status: { notIn: [PaymentStatus.SUCCESSFUL, PaymentStatus.REFUNDED] } },
    data: {
      channel: transaction.channel ?? undefined,
      failureReason: reason,
      gatewayResponse: transaction.gateway_response ?? undefined,
      method: getPaymentMethod(transaction.channel),
      providerPayload: toInputJson(transaction),
      providerRef: getProviderRef(transaction) ?? undefined,
      status: nextStatus,
      verifiedAt: new Date(),
    },
  });

  return nextStatus;
}

async function markPaymentVerificationFailed({
  paymentId,
  reason,
  transaction,
}: {
  paymentId: string;
  reason: string;
  transaction: VerifiedPaystackTransaction;
}) {
  await prisma.payment.updateMany({
    where: { id: paymentId, status: { notIn: [PaymentStatus.SUCCESSFUL, PaymentStatus.REFUNDED] } },
    data: {
      channel: transaction.channel ?? undefined,
      failureReason: reason,
      gatewayResponse: transaction.gateway_response ?? undefined,
      method: getPaymentMethod(transaction.channel),
      providerPayload: toInputJson(transaction),
      providerRef: getProviderRef(transaction) ?? undefined,
      status: PaymentStatus.FAILED,
      verifiedAt: new Date(),
    },
  });
}

export async function completePaystackSubscriptionPayment(
  reference: string,
): Promise<PaystackFinalizeResult> {
  let payment = await prisma.payment.findUnique({
    where: { reference },
    include: {
      plan: true,
      subscription: { select: { id: true } },
      user: { select: { email: true, firstName: true, id: true, lastName: true, username: true } },
    },
  });

  if (!payment) {
    // Renewals have provider-generated references. Only ingest a verified
    // payment tied to an existing customer + plan subscription.
    const verified = await verifyTransaction(reference);
    if (verified.status !== "success" || verified.reference !== reference) return { status: "pending", paymentId: "", reason: "Renewal is not confirmed." };
    const planCode = getTransactionPlanCode(verified);
    if (!planCode || !verified.customer?.customer_code) return { status: "failed", reason: "Unrecognized renewal." };
    const matches = await prisma.subscription.findMany({
      where: { provider: PaymentProvider.PAYSTACK, providerCustomerId: verified.customer.customer_code,
        ...(verified.subscription ? { providerSubscriptionId: verified.subscription } : {}), plan: { providerPriceId: planCode } },
      include: { plan: true, user: { select: { email: true } } }, take: 2,
    });
    if (matches.length !== 1) return { status: "failed", reason: "Renewal subscription could not be identified uniquely." };
    const subscription = matches[0];
    if (verified.currency !== subscription.plan.currency || verified.customer.email.toLowerCase() !== subscription.user.email.toLowerCase()) return { status: "failed", reason: "Renewal customer or currency mismatch." };
    const previous = await prisma.payment.findFirst({ where: { subscriptionId: subscription.id, status: PaymentStatus.SUCCESSFUL }, orderBy: { paidAt: "desc" } });
    if (verified.amount !== (previous?.amountCents ?? subscription.plan.priceCents)) return { status: "failed", reason: "Renewal amount mismatch." };
    payment = await prisma.payment.upsert({ where: { reference }, update: {}, create: {
      reference, userId: subscription.userId, planId: subscription.planId, subscriptionId: subscription.id,
      provider: PaymentProvider.PAYSTACK, status: PaymentStatus.PENDING, amountCents: verified.amount, currency: verified.currency,
    }, include: { plan: true, subscription: { select: { id: true } }, user: { select: { email: true, firstName: true, id: true, lastName: true, username: true } } } });
  }

  if (payment.provider !== PaymentProvider.PAYSTACK) {
    return { status: "failed", paymentId: payment.id, reason: "Payment provider mismatch." };
  }

  if (payment.status === PaymentStatus.SUCCESSFUL) {
    return {
      status: "already_successful",
      paymentId: payment.id,
      subscriptionId: payment.subscriptionId,
    };
  }
  if (payment.status === PaymentStatus.REFUNDED || payment.status === PaymentStatus.CANCELED) return { status: "failed", paymentId: payment.id, reason: "Payment is no longer eligible for activation." };

  if (!payment.plan) {
    return { status: "failed", paymentId: payment.id, reason: "Payment has no plan." };
  }

  const transaction = await verifyTransaction(reference);

  if (transaction.status !== "success") {
    const reason = `Paystack status is ${transaction.status}.`;
    const nextStatus = await markPaymentFromUnsuccessfulVerification({
      paymentId: payment.id,
      reason,
      transaction,
    });

    return {
      status: nextStatus === PaymentStatus.FAILED ? "failed" : "pending",
      paymentId: payment.id,
      reason,
    };
  }

  if (transaction.reference !== payment.reference) {
    await markPaymentVerificationFailed({
      paymentId: payment.id,
      reason: "Paystack reference mismatch.",
      transaction,
    });
    return { status: "failed", paymentId: payment.id, reason: "Paystack reference mismatch." };
  }

  if (transaction.amount !== payment.amountCents) {
    await markPaymentVerificationFailed({
      paymentId: payment.id,
      reason: "Paystack amount mismatch.",
      transaction,
    });
    return { status: "failed", paymentId: payment.id, reason: "Paystack amount mismatch." };
  }

  if (transaction.currency !== payment.currency) {
    await markPaymentVerificationFailed({
      paymentId: payment.id,
      reason: "Paystack currency mismatch.",
      transaction,
    });
    return { status: "failed", paymentId: payment.id, reason: "Paystack currency mismatch." };
  }

  const transactionPlanCode = getTransactionPlanCode(transaction);
  if (transactionPlanCode && transactionPlanCode !== payment.plan.providerPriceId) {
    await markPaymentVerificationFailed({
      paymentId: payment.id,
      reason: "Paystack plan mismatch.",
      transaction,
    });
    return { status: "failed", paymentId: payment.id, reason: "Paystack plan mismatch." };
  }

  const transactionUserId = getTransactionUserId(transaction);
  if (transactionUserId && transactionUserId !== payment.userId) {
    await markPaymentVerificationFailed({
      paymentId: payment.id,
      reason: "Paystack user metadata mismatch.",
      transaction,
    });
    return { status: "failed", paymentId: payment.id, reason: "Paystack user metadata mismatch." };
  }

  if (
    transaction.customer?.email &&
    transaction.customer.email.toLowerCase() !== payment.user.email.toLowerCase()
  ) {
    await markPaymentVerificationFailed({
      paymentId: payment.id,
      reason: "Paystack customer email mismatch.",
      transaction,
    });
    return { status: "failed", paymentId: payment.id, reason: "Paystack customer email mismatch." };
  }

  const paidAt = transaction.paid_at ? new Date(transaction.paid_at) : new Date();
  const providerSubscriptionId =
    typeof transaction.subscription === "string" ? transaction.subscription : null;
  let currentPeriodEnd = billingPeriodEnd(payment.plan.interval, paidAt);
  const linked = payment.subscriptionId ? await prisma.subscription.findUnique({ where: { id: payment.subscriptionId }, select: { providerSubscriptionId: true } }) : null;
  const scheduleCode = providerSubscriptionId ?? linked?.providerSubscriptionId;
  if (scheduleCode) {
    const schedule = await fetchSubscription(scheduleCode);
    const scheduled = schedule.next_payment_date ? new Date(schedule.next_payment_date) : null;
    if (scheduled && Number.isFinite(scheduled.getTime()) && scheduled > paidAt) currentPeriodEnd = scheduled;
  }

  const finalization = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${payment.userId}))`;
    const claimedPayment = await tx.payment.updateMany({
      where: {
        id: payment.id,
        status: { notIn: [PaymentStatus.SUCCESSFUL, PaymentStatus.REFUNDED, PaymentStatus.CANCELED] },
      },
      data: {
        channel: transaction.channel ?? undefined,
        failureReason: null,
        gatewayResponse: transaction.gateway_response ?? undefined,
        method: getPaymentMethod(transaction.channel),
        paidAt,
        providerPayload: toInputJson(transaction),
        providerRef: getProviderRef(transaction) ?? undefined,
        status: PaymentStatus.SUCCESSFUL,
        nextVerificationAt: null,
        verifiedAt: new Date(),
      },
    });

    if (claimedPayment.count === 0) {
      const existingPayment = await tx.payment.findUnique({
        where: { id: payment.id },
        select: { subscriptionId: true },
      });

      return {
        didFinalize: false,
        subscriptionId: existingPayment?.subscriptionId ?? null,
      };
    }

    const subscriptionSelect = { id: true, currentPeriodStart: true, currentPeriodEnd: true, canceledAt: true, status: true } as const;
    // A verification response can introduce the provider code after the local
    // row was created. An unsuccessful code lookup must still reuse that row.
    let existingSubscription = providerSubscriptionId
      ? await tx.subscription.findFirst({
          where: {
            provider: PaymentProvider.PAYSTACK,
            providerSubscriptionId,
            userId: payment.userId,
          },
          select: subscriptionSelect,
        })
      : null;

    if (!existingSubscription && payment.subscriptionId) {
      existingSubscription = await tx.subscription.findFirst({
        where: {
          id: payment.subscriptionId,
          userId: payment.userId,
          provider: PaymentProvider.PAYSTACK,
          ...(providerSubscriptionId ? { OR: [{ providerSubscriptionId }, { providerSubscriptionId: null }] } : {}),
        },
        select: subscriptionSelect,
      });
      if (!existingSubscription) throw new Error("Payment subscription does not match the verified Paystack subscription.");
    }

    if (!existingSubscription) {
      existingSubscription = await tx.subscription.findFirst({
        where: {
          planId: payment.plan!.id,
          provider: PaymentProvider.PAYSTACK,
          providerSubscriptionId: null,
          status: {
            in: [
              SubscriptionStatus.ACTIVE,
              SubscriptionStatus.TRIALING,
              SubscriptionStatus.PAST_DUE,
              SubscriptionStatus.EXPIRED,
            ],
          },
          userId: payment.userId,
        },
        orderBy: { createdAt: "desc" },
        select: subscriptionSelect,
      });
    }

    const isOlderPayment = existingSubscription?.currentPeriodStart && existingSubscription.currentPeriodStart > paidAt;
    const renewalStopped = existingSubscription?.canceledAt && existingSubscription.canceledAt >= paidAt;
    const subscription = existingSubscription && isOlderPayment
      ? existingSubscription
      : existingSubscription
      ? await tx.subscription.update({
          where: { id: existingSubscription.id },
          data: {
            canceledAt: renewalStopped ? existingSubscription.canceledAt : null,
            currentPeriodEnd: existingSubscription.currentPeriodEnd && existingSubscription.currentPeriodEnd > currentPeriodEnd ? existingSubscription.currentPeriodEnd : currentPeriodEnd,
            currentPeriodStart: paidAt,
            planId: payment.plan!.id,
            providerCustomerId: transaction.customer?.customer_code ?? null,
            providerSubscriptionId: providerSubscriptionId ?? undefined,
            status: renewalStopped ? SubscriptionStatus.CANCELED : SubscriptionStatus.ACTIVE,
          },
          select: { id: true },
        })
      : await tx.subscription.create({
          data: {
            currentPeriodEnd,
            currentPeriodStart: paidAt,
            planId: payment.plan!.id,
            provider: PaymentProvider.PAYSTACK,
            providerCustomerId: transaction.customer?.customer_code ?? null,
            providerSubscriptionId,
            status: SubscriptionStatus.ACTIVE,
            userId: payment.userId,
          },
          select: { id: true },
        });

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        channel: transaction.channel ?? undefined,
        failureReason: null,
        gatewayResponse: transaction.gateway_response ?? undefined,
        method: getPaymentMethod(transaction.channel),
        paidAt,
        providerPayload: toInputJson(transaction),
        providerRef: getProviderRef(transaction) ?? undefined,
        status: PaymentStatus.SUCCESSFUL,
        subscriptionId: subscription.id,
        nextVerificationAt: null,
        verifiedAt: new Date(),
      },
    });

    await tx.invoice.upsert({
      where: { paymentId: payment.id },
      create: {
        invoiceNo: `STD-INV-${reference.slice(-12).toUpperCase()}`,
        metadata: toInputJson({
          currency: transaction.currency,
          provider: "paystack",
          reference,
        }),
        paymentId: payment.id,
      },
      update: {
        metadata: toInputJson({
          currency: transaction.currency,
          provider: "paystack",
          reference,
        }),
      },
    });

    return {
      didFinalize: true,
      subscriptionId: subscription.id,
    };
  });

  if (!finalization.didFinalize) {
    return {
      status: "already_successful",
      paymentId: payment.id,
      subscriptionId: finalization.subscriptionId,
    };
  }

  const { subscriptionId } = finalization;
  if (!subscriptionId) {
    return {
      status: "failed",
      paymentId: payment.id,
      reason: "Subscription was not created.",
    };
  }

  try {
    const recipientName =
      [payment.user.firstName, payment.user.lastName].filter(Boolean).join(" ") ||
      payment.user.username ||
      "there";

    await sendSubscriptionPaymentEmail({
      amountCents: payment.amountCents,
      currency: payment.currency,
      currentPeriodEnd,
      planName: payment.plan.name,
      recipientEmail: payment.user.email,
      recipientName,
    });
  } catch (error) {
    console.error("[billing] subscription email failed", error);
  }

  try {
    await createStudentNotification({
      actionUrl: "/student/settings/billing",
      body: `${payment.plan.name} is active until ${currentPeriodEnd.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}.`,
      metadata: toInputJson({
        paymentId: payment.id,
        planId: payment.plan.id,
        subscriptionId,
      }),
      title: "Your Studora plan is active",
      type: UpdateType.GENERAL,
      userId: payment.userId,
    });
  } catch (error) {
    console.error("[billing] subscription notification failed", error);
  }

  return { status: "success", paymentId: payment.id, subscriptionId };
}

export async function recoverPendingPaystackPayments({
  limit = 25,
  olderThanMinutes = 15,
}: {
  limit?: number;
  olderThanMinutes?: number;
} = {}) {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);
  const payments = await prisma.payment.findMany({
    where: {
      createdAt: { lt: cutoff },
      provider: PaymentProvider.PAYSTACK,
      status: PaymentStatus.PENDING,
      nextVerificationAt: { lte: new Date() },
    },
    orderBy: [{ nextVerificationAt: "asc" }, { createdAt: "asc" }],
    select: { reference: true, id: true, verificationAttempts: true },
    take: limit,
  });

  const results = [];
  for (const payment of payments) {
    // Move the attempt to the back of the queue even if the provider times out.
    // Never declare an uncertain charge failed just because it is old.
    const delayMinutes = Math.min(360, 5 * 2 ** Math.min(payment.verificationAttempts, 7));
    const claimed = await prisma.payment.updateMany({ where: { id: payment.id, status: PaymentStatus.PENDING, nextVerificationAt: { lte: new Date() } }, data: { verificationAttempts: { increment: 1 }, nextVerificationAt: new Date(Date.now() + delayMinutes * 60_000) } });
    if (!claimed.count) continue;
    try {
      results.push({
        reference: payment.reference,
        result: await completePaystackSubscriptionPayment(payment.reference),
      });
    } catch (error) {
      results.push({
        error: error instanceof Error ? error.message : "Unknown recovery error.",
        reference: payment.reference,
      });
    }
  }

  return { checked: payments.length, results };
}
