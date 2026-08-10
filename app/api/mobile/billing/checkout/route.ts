import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import {
  PaymentProvider,
  PaymentStatus,
  PlanTier,
  SubscriptionStatus,
} from "@/app/generated/prisma/client";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { initializeTransaction } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function getAppBaseUrl() {
  const baseUrl = process.env.APP_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  return baseUrl?.replace(/\/+$/, "") ?? "http://localhost:3000";
}

export async function POST(request: Request) {
  try {
    const { user, errorResponse } = await requireMobileStudentUser(request);
    if (errorResponse) return errorResponse;

    const limited = await rateLimit({
      key: `studora:ratelimit:mobile-billing-checkout:${user.id}`,
      limit: 10,
      windowSeconds: 60 * 60,
    });

    if (!limited.allowed) {
      return NextResponse.json(
        { error: "Too many checkout attempts. Try again shortly." },
        { headers: { "Retry-After": String(limited.resetSeconds) }, status: 429 },
      );
    }

    const body = (await request.json().catch(() => null)) as { planSlug?: unknown } | null;
    const planSlug = typeof body?.planSlug === "string" ? body.planSlug.trim() : "";
    if (!planSlug) {
      return NextResponse.json({ error: "planSlug is required." }, { status: 400 });
    }

    const plan = await prisma.plan.findUnique({ where: { slug: planSlug } });
    if (!plan || !plan.isActive || plan.tier === PlanTier.FREE || !plan.providerPriceId) {
      return NextResponse.json({ error: "This plan is not available for checkout." }, { status: 400 });
    }

    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        planId: plan.id,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
        userId: user.id,
      },
      select: { id: true },
    });

    if (existingSubscription) {
      return NextResponse.json({ error: "This plan is already active." }, { status: 409 });
    }

    const reference = `studora_${randomUUID()}`;

    await prisma.payment.create({
      data: {
        amountCents: plan.priceCents,
        currency: plan.currency,
        metadata: toInputJson({ channel: "mobile", planId: plan.id, userId: user.id }),
        planId: plan.id,
        provider: PaymentProvider.PAYSTACK,
        reference,
        status: PaymentStatus.PENDING,
        userId: user.id,
      },
    });

    const result = await initializeTransaction({
      amountCents: plan.priceCents,
      callbackUrl: `${getAppBaseUrl()}/billing/callback`,
      email: user.email,
      metadata: { channel: "mobile", planId: plan.id, userId: user.id },
      planCode: plan.providerPriceId,
      reference,
    });

    await prisma.payment.update({
      where: { reference },
      data: {
        accessCode: result.access_code,
        providerPayload: toInputJson({ initialize: result }),
      },
    });

    return NextResponse.json(
      {
        accessCode: result.access_code,
        authorizationUrl: result.authorization_url,
        callbackUrl: `${getAppBaseUrl()}/billing/callback`,
        plan: {
          amountCents: plan.priceCents,
          currency: plan.currency,
          name: plan.name,
          slug: plan.slug,
        },
        reference,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[mobile-billing-checkout]", error);
    return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
