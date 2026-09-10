"use server";

import { BillingConflict, reserveBillingCheckout } from "@/lib/billing-checkout";
import { getBillingManagementUrl } from "@/lib/billing-management";
import { redirect } from "next/navigation";

import {
  PaymentStatus,
  PlanTier,
} from "@/app/generated/prisma/client";
import { getPublicAppBaseUrl } from "@/lib/app-url";
import { requireStudentUser } from "@/lib/auth/current-user";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
import { assertPaystackPlanMatches, initializeTransaction } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

function getCheckoutErrorPath(returnPathOrFormData?: string | FormData) {
  const fallback = "/pricing";
  const returnPath = typeof returnPathOrFormData === "string" ? returnPathOrFormData : fallback;
  const safeReturnPath =
    returnPath.startsWith("/") && !returnPath.startsWith("//") ? returnPath : fallback;

  return (error: string) => {
    const separator = safeReturnPath.includes("?") ? "&" : "?";
    return `${safeReturnPath}${separator}checkoutError=${encodeURIComponent(error)}`;
  };
}

export async function startCheckout(
  planSlug: string,
  returnPathOrFormData?: string | FormData,
) {
  const user = await requireStudentUser();
  const checkoutErrorPath = getCheckoutErrorPath(returnPathOrFormData);

  const limit = await rateLimit({
    key: `studora:ratelimit:billing-checkout:${user.id}`,
    limit: 10,
    windowSeconds: 60 * 60,
  });

  if (!limit.allowed) {
    redirect(checkoutErrorPath("rate-limited"));
  }

  const plan = await prisma.plan.findUnique({ where: { slug: planSlug } });

  if (!plan || !plan.isActive || plan.tier === PlanTier.FREE || !plan.providerPriceId) {
    redirect(checkoutErrorPath("invalid-plan"));
  }

  let reference: string;
  try {
    reference = (await reserveBillingCheckout(user.id, plan)).reference;
  } catch (error) {
    if (error instanceof BillingConflict) redirect(checkoutErrorPath("billing-conflict"));
    throw error;
  }

  let authorizationUrl: string;

  try {
    await assertPaystackPlanMatches({
      amountCents: plan.priceCents,
      currency: plan.currency,
      name: plan.name,
      planCode: plan.providerPriceId,
    });

    const result = await initializeTransaction({
      amountCents: plan.priceCents,
      email: user.email,
      planCode: plan.providerPriceId,
      reference,
      callbackUrl: `${getPublicAppBaseUrl()}/billing/callback`,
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
    await prisma.payment.update({
      where: { reference },
      data: {
        failureReason: error instanceof Error ? error.message : "Checkout initialization failed.",
        status: PaymentStatus.FAILED,
      },
    });
    console.error("[billing] checkout initialization failed", error);
    redirect(checkoutErrorPath("init-failed"));
  }

  redirect(authorizationUrl);
}

export async function manageSubscription(formData: FormData) {
  const user = await requireStudentUser();
  let url: string;
  const subscriptionId = formData.get("subscriptionId");
  try { url = await getBillingManagementUrl(user.id, typeof subscriptionId === "string" ? subscriptionId : undefined); }
  catch { redirect("/student/settings/billing?managementError=unavailable"); }
  redirect(url);
}
