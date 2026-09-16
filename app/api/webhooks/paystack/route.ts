import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

import { SubscriptionStatus } from "@/app/generated/prisma/client";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { completePaystackSubscriptionPayment } from "@/lib/paystack-finalize";
import prisma from "@/lib/prisma";
import { fetchSubscription } from "@/lib/paystack";
import { applySageDowngradeGracePeriodForUser } from "@/lib/subscription-downgrade";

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

  return `${payload.event}:${identifier}:${String(payload.data.paid ?? payload.data.status ?? "")}`;
}

async function handleChargeSuccess(data: PaystackWebhookPayload["data"]) {
  const reference = typeof data.reference === "string" ? data.reference : null;
  if (!reference) return;

  const result = await completePaystackSubscriptionPayment(reference);
  if (result.status === "failed" || result.status === "pending") throw new Error(`Payment reconciliation incomplete: ${result.reason}`);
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

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
    const exact = await tx.subscription.findFirst({
      where: { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode, userId: user.id },
      select: { id: true },
    });
    if (exact) return;

    const candidates = await tx.subscription.findMany({
      where: {
        planId: plan.id,
        provider: "PAYSTACK",
        providerSubscriptionId: null,
        canceledAt: null,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING, SubscriptionStatus.PAST_DUE] },
        userId: user.id,
      },
      select: { id: true },
      take: 2,
    });
    // Retry early or ambiguous events rather than granting access or choosing
    // an arbitrary row when legacy duplicates require reconciliation.
    if (candidates.length !== 1) {
      throw new Error("Waiting for one verified subscription before linking subscription.");
    }
    await tx.subscription.update({
      where: { id: candidates[0].id },
      data: {
        providerSubscriptionId: subscriptionCode,
      },
    });
  });
  await handleSubscriptionDisable(data);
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

async function handleSubscriptionDisable(data: PaystackWebhookPayload["data"]) {
  const subscriptionCode =
    typeof data.subscription_code === "string" ? data.subscription_code : null;
  if (!subscriptionCode) return;

  const subscriptions = await prisma.subscription.findMany({ where: { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode }, select: { id: true, userId: true } });
  if (!subscriptions.length) throw new Error("Subscription has not been linked yet. Retry this event.");
  for (const subscription of subscriptions) {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${subscription.userId}))`;
      // Read current provider state so a delayed cancellation cannot overwrite
      // a later reactivation. Registration alone never creates entitlement.
      const remote = await fetchSubscription(subscriptionCode);
      const ending = ["non-renewing", "cancelled", "complete"].includes(remote.status);
      const scheduled = remote.next_payment_date ? new Date(remote.next_payment_date) : null;
      await tx.subscription.update({ where: { id: subscription.id }, data: {
        ...(ending ? { status: SubscriptionStatus.CANCELED, canceledAt: new Date() } : remote.status === "active" ? { status: SubscriptionStatus.ACTIVE, canceledAt: null } : {}),
        ...(scheduled && Number.isFinite(scheduled.getTime()) ? { currentPeriodEnd: scheduled } : {}),
      } });
      await applySageDowngradeGracePeriodForUser(subscription.userId, tx);
    }, { timeout: 25_000 });
  }
}

async function handleInvoicePaymentFailed(data: PaystackWebhookPayload["data"]) {
  const subscriptionData = data.subscription as { subscription_code?: string } | undefined;
  const subscriptionCode =
    typeof data.subscription_code === "string"
      ? data.subscription_code
      : subscriptionData?.subscription_code ?? null;
  if (!subscriptionCode) return;

  await prisma.subscription.updateMany({
    where: { provider: "PAYSTACK", providerSubscriptionId: subscriptionCode, canceledAt: null, status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] }, currentPeriodEnd: { lte: new Date() } },
    data: { status: SubscriptionStatus.PAST_DUE },
  });
}

async function handleInvoicePaymentSuccess(data: PaystackWebhookPayload["data"]) {
  if (data.paid === false) return;
  const transaction = data.transaction as { reference?: string } | undefined;
  const reference = typeof data.reference === "string" ? data.reference : transaction?.reference;
  if (reference) {
    await handleChargeSuccess({ reference });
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
      case "subscription.not_renew":
      case "subscription.enable":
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
