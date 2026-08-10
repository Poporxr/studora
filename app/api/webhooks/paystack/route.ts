import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

import { PaymentStatus, SubscriptionStatus } from "@/app/generated/prisma/client";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { completePaystackSubscriptionPayment } from "@/lib/paystack-finalize";
import prisma from "@/lib/prisma";
import { SAGE_FREE_RETENTION_DAYS } from "@/lib/sage-retention";

export const runtime = "nodejs";

type PaystackWebhookPayload = {
  event: string;
  data: Record<string, unknown> & {
    id?: number | string;
    reference?: string;
    subscription_code?: string;
    customer?: { email?: string };
    plan?: { plan_code?: string } | null;
    plan_object?: { plan_code?: string } | null;
  };
};

function verifySignature(rawBody: string, signature: string | null) {
  if (!signature) return false;

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) return false;

  const expected = createHmac("sha512", secretKey).update(rawBody).digest("hex");
  const expectedBuffer = Buffer.from(expected, "utf8");
  const signatureBuffer = Buffer.from(signature, "utf8");

  if (expectedBuffer.length !== signatureBuffer.length) return false;

  return timingSafeEqual(expectedBuffer, signatureBuffer);
}

function getExternalId(payload: PaystackWebhookPayload) {
  const identifier =
    payload.data.id ?? payload.data.reference ?? payload.data.subscription_code ?? "unknown";

  return `${payload.event}:${identifier}`;
}

async function handleChargeSuccess(data: PaystackWebhookPayload["data"]) {
  const reference = typeof data.reference === "string" ? data.reference : null;
  if (!reference) return;

  await completePaystackSubscriptionPayment(reference);
}

async function handleSubscriptionCreate(data: PaystackWebhookPayload["data"]) {
  const email = data.customer?.email;
  const planCode = data.plan?.plan_code ?? data.plan_object?.plan_code;
  const subscriptionCode =
    typeof data.subscription_code === "string" ? data.subscription_code : null;

  if (!email || !planCode || !subscriptionCode) return;

  const [user, plan] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.plan.findFirst({ where: { providerPriceId: planCode }, select: { id: true } }),
  ]);

  if (!user || !plan) return;

  const nextPaymentDate =
    typeof data.next_payment_date === "string" ? new Date(data.next_payment_date) : null;

  const existing = await prisma.subscription.findFirst({
    where: {
      OR: [
        { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode },
        {
          planId: plan.id,
          provider: "PAYSTACK",
          providerSubscriptionId: null,
          status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING, SubscriptionStatus.PAST_DUE] },
          userId: user.id,
        },
      ],
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.subscription.update({
      where: { id: existing.id },
      data: {
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: nextPaymentDate,
        canceledAt: null,
        providerSubscriptionId: subscriptionCode,
      },
    });
    return;
  }

  const subscription = await prisma.subscription.create({
    data: {
      userId: user.id,
      planId: plan.id,
      status: SubscriptionStatus.ACTIVE,
      provider: "PAYSTACK",
      providerCustomerId:
        typeof data.customer === "object" && data.customer && "customer_code" in data.customer
          ? String((data.customer as { customer_code?: unknown }).customer_code ?? "")
          : null,
      providerSubscriptionId: subscriptionCode,
      currentPeriodStart: new Date(),
      currentPeriodEnd: nextPaymentDate,
    },
  });

  // Link the payment that initiated this subscription, if we can find one.
  await prisma.payment.updateMany({
    where: { userId: user.id, planId: plan.id, subscriptionId: null, status: PaymentStatus.SUCCESSFUL },
    data: { subscriptionId: subscription.id },
  });
}

/**
 * Downgrading to free shouldn't instantly expire a user's existing Sage
 * history the moment their card is disabled — that's a jarring "you just
 * lost everything" surprise. Instead, every currently-unlimited (expiresAt:
 * null) session they have gets a fresh 7-day countdown starting from the
 * downgrade, same length as a brand-new free conversation gets. The 30-cap
 * only starts applying going forward, at their next new session — nothing
 * gets deleted here.
 */
async function applySageDowngradeGracePeriod(subscriptionCode: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode },
    select: { userId: true },
  });
  if (!subscription) return;

  const graceExpiry = new Date();
  graceExpiry.setDate(graceExpiry.getDate() + SAGE_FREE_RETENTION_DAYS);

  await prisma.sageChatSession.updateMany({
    where: { expiresAt: null, toolSession: { userId: subscription.userId, deletedAt: null } },
    data: { expiresAt: graceExpiry },
  });
}

async function handleSubscriptionDisable(data: PaystackWebhookPayload["data"]) {
  const subscriptionCode =
    typeof data.subscription_code === "string" ? data.subscription_code : null;
  if (!subscriptionCode) return;

  await prisma.subscription.updateMany({
    where: { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode },
    data: {
      status: SubscriptionStatus.CANCELED,
      canceledAt: new Date(),
    },
  });

  await applySageDowngradeGracePeriod(subscriptionCode);
}

async function handleInvoicePaymentFailed(data: PaystackWebhookPayload["data"]) {
  const subscriptionData = data.subscription as { subscription_code?: string } | undefined;
  const subscriptionCode =
    typeof data.subscription_code === "string"
      ? data.subscription_code
      : subscriptionData?.subscription_code ?? null;
  if (!subscriptionCode) return;

  await prisma.subscription.updateMany({
    where: { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode },
    data: { status: SubscriptionStatus.PAST_DUE },
  });
}

async function handleInvoicePaymentSuccess(data: PaystackWebhookPayload["data"]) {
  const reference = typeof data.reference === "string" ? data.reference : null;
  if (reference) {
    await completePaystackSubscriptionPayment(reference);
  }
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!verifySignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as PaystackWebhookPayload;
  const externalId = getExternalId(payload);

  const existingEvent = await prisma.webhookEvent.findUnique({
    where: { provider_externalId: { provider: "paystack", externalId } },
    select: { processedAt: true },
  });

  if (existingEvent?.processedAt) {
    return NextResponse.json({ success: true, duplicate: true });
  }

  await prisma.webhookEvent.upsert({
    where: { provider_externalId: { provider: "paystack", externalId } },
    create: {
      attemptCount: 1,
      eventType: payload.event,
      externalId,
      lastAttemptAt: new Date(),
      payload: toInputJson(payload),
      provider: "paystack",
    },
    update: {
      attemptCount: { increment: 1 },
      eventType: payload.event,
      lastAttemptAt: new Date(),
      payload: toInputJson(payload),
    },
  });

  try {
    switch (payload.event) {
      case "charge.success":
        await handleChargeSuccess(payload.data);
        break;
      case "subscription.create":
        await handleSubscriptionCreate(payload.data);
        break;
      case "subscription.disable":
        await handleSubscriptionDisable(payload.data);
        break;
      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(payload.data);
        break;
      case "invoice.update":
      case "invoice.payment_success":
        await handleInvoicePaymentSuccess(payload.data);
        break;
      default:
        break;
    }

    await prisma.webhookEvent.upsert({
      where: { provider_externalId: { provider: "paystack", externalId } },
      create: {
        provider: "paystack",
        externalId,
        eventType: payload.event,
        payload: toInputJson(payload),
        processedAt: new Date(),
      },
      update: {
        eventType: payload.event,
        payload: toInputJson(payload),
        processedAt: new Date(),
        error: null,
        lastAttemptAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    await prisma.webhookEvent.upsert({
      where: { provider_externalId: { provider: "paystack", externalId } },
      create: {
        provider: "paystack",
        externalId,
        eventType: payload.event,
        payload: toInputJson(payload),
        error: error instanceof Error ? error.message : "Unknown webhook error.",
      },
      update: {
        error: error instanceof Error ? error.message : "Unknown webhook error.",
        lastAttemptAt: new Date(),
      },
    });

    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
