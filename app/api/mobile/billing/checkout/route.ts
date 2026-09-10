import { safeMobileBillingReturnUrl } from "@/lib/mobile-billing-return-url";
import { BillingConflict, reserveBillingCheckout } from "@/lib/billing-checkout";
import { NextResponse } from "next/server";

import {
  PaymentStatus,
  PlanTier,
} from "@/app/generated/prisma/client";
import { getPublicAppBaseUrl } from "@/lib/app-url";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { assertPaystackPlanMatches, initializeTransaction } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function getMobileCheckoutCallbackUrl() {
  return process.env.MOBILE_PAYSTACK_CALLBACK_URL || `${getPublicAppBaseUrl()}/billing/mobile-callback`;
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

    const body = (await request.json().catch(() => null)) as {
      mobileReturnUrl?: unknown;
      planSlug?: unknown;
      channel?: unknown;
    } | null;
    if (body?.channel === "store" || process.env.MOBILE_PAYSTACK_ENABLED === "false") {
      return NextResponse.json({ error: "Paystack checkout is unavailable in this build." }, { status: 403 });
    }
    const planSlug = typeof body?.planSlug === "string" ? body.planSlug.trim() : "";
    const mobileReturnUrl = safeMobileBillingReturnUrl(body?.mobileReturnUrl);
    if (!planSlug) {
      return NextResponse.json({ error: "planSlug is required." }, { status: 400 });
    }

    const plan = await prisma.plan.findUnique({ where: { slug: planSlug } });
    if (!plan || !plan.isActive || plan.tier === PlanTier.FREE || !plan.providerPriceId) {
      return NextResponse.json({ error: "This plan is not available for checkout." }, { status: 400 });
    }

    const { reference } = await reserveBillingCheckout(user.id, plan);

    let result;

    try {
      await assertPaystackPlanMatches({
        amountCents: plan.priceCents,
        currency: plan.currency,
        name: plan.name,
        planCode: plan.providerPriceId,
      });

      const callbackUrl = `${getMobileCheckoutCallbackUrl()}?returnUrl=${encodeURIComponent(mobileReturnUrl)}`;

      result = await initializeTransaction({
        amountCents: plan.priceCents,
        callbackUrl,
        email: user.email,
        metadata: { channel: "mobile", planId: plan.id, userId: user.id },
        planCode: plan.providerPriceId,
        reference,
      });
    } catch (error) {
      await prisma.payment.update({
        where: { reference },
        data: {
          failureReason: error instanceof Error ? error.message : "Checkout initialization failed.",
          status: PaymentStatus.FAILED,
        },
      });

      throw error;
    }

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
        callbackUrl: getMobileCheckoutCallbackUrl(),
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
    if (error instanceof BillingConflict) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("[mobile-billing-checkout]", error);
    return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
