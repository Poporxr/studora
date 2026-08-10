import { NextResponse } from "next/server";

import { PaymentStatus } from "@/app/generated/prisma/client";
import { requireMobileStudentUser } from "@/lib/mobile-auth";
import { completePaystackSubscriptionPayment } from "@/lib/paystack-finalize";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { user, errorResponse } = await requireMobileStudentUser(request);
    if (errorResponse) return errorResponse;

    const limited = await rateLimit({
      key: `studora:ratelimit:mobile-paystack-status:${user.id}`,
      limit: 60,
      windowSeconds: 60,
    });

    if (!limited.allowed) {
      return NextResponse.json(
        { error: "Too many payment status checks. Try again shortly." },
        { headers: { "Retry-After": String(limited.resetSeconds) }, status: 429 },
      );
    }

    const { searchParams } = new URL(request.url);
    const reference = searchParams.get("reference") ?? searchParams.get("trxref") ?? "";
    if (!reference) {
      return NextResponse.json({ error: "reference is required." }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { reference },
      select: {
        amountCents: true,
        createdAt: true,
        currency: true,
        failureReason: true,
        gatewayResponse: true,
        id: true,
        paidAt: true,
        plan: { select: { name: true, slug: true } },
        reference: true,
        status: true,
        subscriptionId: true,
        userId: true,
        verifiedAt: true,
      },
    });

    if (!payment || payment.userId !== user.id) {
      return NextResponse.json({ error: "Payment was not found." }, { status: 404 });
    }

    let finalizeResult = null;
    if (payment.status === PaymentStatus.PENDING) {
      finalizeResult = await completePaystackSubscriptionPayment(reference);
    }

    const latest = await prisma.payment.findUnique({
      where: { reference },
      select: {
        amountCents: true,
        createdAt: true,
        currency: true,
        failureReason: true,
        gatewayResponse: true,
        paidAt: true,
        plan: { select: { name: true, slug: true } },
        reference: true,
        status: true,
        subscriptionId: true,
        verifiedAt: true,
      },
    });

    return NextResponse.json(
      {
        finalizeResult,
        payment: latest,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[mobile-paystack-status]", error);
    return NextResponse.json({ error: "Could not verify payment." }, { status: 500 });
  }
}
