import {
  BillingInterval,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
  SubscriptionStatus,
  UpdateType,
} from "@/app/generated/prisma/client";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { sendSubscriptionPaymentEmail } from "@/lib/email/send-subscription-payment-email";
import { verifyTransaction, type PaystackTransaction as VerifiedPaystackTransaction } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { createStudentNotification } from "@/lib/student-notification-delivery";

export type PaystackFinalizeResult =
  | { status: "success"; paymentId: string; subscriptionId: string }
  | { status: "already_successful"; paymentId: string; subscriptionId: string | null }
  | { status: "pending"; paymentId: string; reason: string }
  | { status: "failed"; paymentId?: string; reason: string };

function periodEndFromInterval(interval: BillingInterval, startedAt: Date) {
  const result = new Date(startedAt);

  if (interval === BillingInterval.YEARLY) {
    result.setFullYear(result.getFullYear() + 1);
    return result;
  }

  if (interval === BillingInterval.TERMLY) {
    result.setMonth(result.getMonth() + 3);
    return result;
  }

  result.setMonth(result.getMonth() + 1);
  return result;
}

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

  await prisma.payment.update({
    where: { id: paymentId },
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
  await prisma.payment.update({
    where: { id: paymentId },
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
  const payment = await prisma.payment.findUnique({
    where: { reference },
    include: {
      plan: true,
      subscription: { select: { id: true } },
      user: { select: { email: true, firstName: true, id: true, lastName: true, username: true } },
    },
  });

  if (!payment) {
    return { status: "failed", reason: "Payment reference was not found." };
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
  const currentPeriodEnd = periodEndFromInterval(payment.plan.interval, paidAt);

  const finalization = await prisma.$transaction(async (tx) => {
    const claimedPayment = await tx.payment.updateMany({
      where: {
        id: payment.id,
        status: { not: PaymentStatus.SUCCESSFUL },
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

    const existingSubscription = providerSubscriptionId
      ? await tx.subscription.findFirst({
          where: {
            provider: PaymentProvider.PAYSTACK,
            providerSubscriptionId,
          },
          select: { id: true },
        })
      : payment.subscriptionId
        ? await tx.subscription.findUnique({
            where: { id: payment.subscriptionId },
            select: { id: true },
          })
        : await tx.subscription.findFirst({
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
            select: { id: true },
          });

    const subscription = existingSubscription
      ? await tx.subscription.update({
          where: { id: existingSubscription.id },
          data: {
            canceledAt: null,
            currentPeriodEnd,
            currentPeriodStart: paidAt,
            planId: payment.plan!.id,
            providerCustomerId: transaction.customer?.customer_code ?? null,
            providerSubscriptionId: providerSubscriptionId ?? undefined,
            status: SubscriptionStatus.ACTIVE,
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
    },
    orderBy: { createdAt: "asc" },
    select: { reference: true },
    take: limit,
  });

  const results = [];
  for (const payment of payments) {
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
