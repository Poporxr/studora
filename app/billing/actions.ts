"use server";

import { randomUUID } from "crypto";
import { redirect } from "next/navigation";

import {
  PaymentProvider,
  PaymentStatus,
  PlanTier,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { initializeTransaction } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

function getAppBaseUrl() {
  const baseUrl = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  return baseUrl?.replace(/\/+$/, "") ?? "http://localhost:3000";
}

export async function startCheckout(planSlug: string) {
  const user = await requireStudentUser();

  const limit = await rateLimit({
    key: `studora:ratelimit:billing-checkout:${user.id}`,
    limit: 10,
    windowSeconds: 60 * 60,
  });

  if (!limit.allowed) {
    redirect("/pricing?checkoutError=rate-limited");
  }

  const plan = await prisma.plan.findUnique({ where: { slug: planSlug } });

  if (!plan || !plan.isActive || plan.tier === PlanTier.FREE || !plan.providerPriceId) {
    redirect("/pricing?checkoutError=invalid-plan");
  }

  const existingSubscription = await prisma.subscription.findFirst({
    where: {
      userId: user.id,
      planId: plan.id,
      status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
    },
    select: { id: true },
  });

  if (existingSubscription) {
    redirect("/pricing?checkoutError=already-subscribed");
  }

  const reference = `studora_${randomUUID()}`;

  await prisma.payment.create({
    data: {
      userId: user.id,
      planId: plan.id,
      provider: PaymentProvider.PAYSTACK,
      status: PaymentStatus.PENDING,
      amountCents: plan.priceCents,
      currency: plan.currency,
      reference,
    },
  });

  let authorizationUrl: string;

  try {
    const result = await initializeTransaction({
      email: user.email,
      planCode: plan.providerPriceId,
      reference,
      callbackUrl: `${getAppBaseUrl()}/billing/callback`,
      metadata: { userId: user.id, planId: plan.id },
    });
    await prisma.payment.update({
      where: { reference },
      data: {
        accessCode: result.access_code,
        providerPayload: toInputJson({ initialize: result }),
      },
    });
    authorizationUrl = result.authorization_url;
  } catch (error) {
    console.error("[billing] checkout initialization failed", error);
    redirect("/pricing?checkoutError=init-failed");
  }

  redirect(authorizationUrl);
}
