import "dotenv/config";

import { BillingInterval, PlanTier } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { createPaystackPlan, findPaystackPlanByName, updatePaystackPlan } from "../lib/paystack";

const shouldSyncPaystack = process.env.SYNC_PAYSTACK_PLANS === "1";

const planSeeds = [
  {
    name: "Studora Free",
    interval: BillingInterval.MONTHLY,
    paystackInterval: null,
    priceCents: 0,
    sageBookmarkContextEnabled: false,
    sageChatRetentionDays: 3,
    sageDailyMessageLimit: 10,
    sageDocumentUploadsEnabled: false,
    sageMaxInputChars: 1000,
    sageMonthlyCredits: 300,
    sagePostContextEnabled: false,
    slug: "free-monthly",
    subscriptionBadgeEnabled: false,
    tier: PlanTier.FREE,
    toolLimits: {
      SAGE: { generationsPerDay: 10, maxInputChars: 1000, monthlyCredits: 300 },
    },
  },
  {
    name: "Studora Plus Monthly",
    interval: BillingInterval.MONTHLY,
    paystackInterval: "monthly" as const,
    priceCents: 250_000,
    sageBookmarkContextEnabled: true,
    sageChatRetentionDays: 90,
    sageDailyMessageLimit: 50,
    sageDocumentUploadsEnabled: true,
    sageMaxInputChars: 6000,
    sageMonthlyCredits: 1500,
    sagePostContextEnabled: true,
    slug: "pro-monthly",
    subscriptionBadgeEnabled: false,
    tier: PlanTier.PRO,
    toolLimits: {
      SAGE: { generationsPerDay: 50, maxInputChars: 6000, monthlyCredits: 1500 },
    },
  },
  {
    name: "Studora Plus Yearly",
    interval: BillingInterval.YEARLY,
    paystackInterval: "annually" as const,
    priceCents: 2_500_000,
    sageBookmarkContextEnabled: true,
    sageChatRetentionDays: 90,
    sageDailyMessageLimit: 50,
    sageDocumentUploadsEnabled: true,
    sageMaxInputChars: 6000,
    sageMonthlyCredits: 1500,
    sagePostContextEnabled: true,
    slug: "pro-yearly",
    subscriptionBadgeEnabled: false,
    tier: PlanTier.PRO,
    toolLimits: {
      SAGE: { generationsPerDay: 50, maxInputChars: 6000, monthlyCredits: 1500 },
    },
  },
  {
    name: "Studora Pro Monthly",
    interval: BillingInterval.MONTHLY,
    paystackInterval: "monthly" as const,
    priceCents: 500_000,
    sageBookmarkContextEnabled: true,
    sageChatRetentionDays: null,
    sageDailyMessageLimit: 150,
    sageDocumentUploadsEnabled: true,
    sageMaxInputChars: 10000,
    sageMonthlyCredits: 4500,
    sagePostContextEnabled: true,
    slug: "premium-monthly",
    subscriptionBadgeEnabled: true,
    tier: PlanTier.PREMIUM,
    toolLimits: {
      SAGE: { generationsPerDay: 150, maxInputChars: 10000, monthlyCredits: 4500 },
    },
  },
  {
    name: "Studora Pro Yearly",
    interval: BillingInterval.YEARLY,
    paystackInterval: "annually" as const,
    priceCents: 5_000_000,
    sageBookmarkContextEnabled: true,
    sageChatRetentionDays: null,
    sageDailyMessageLimit: 150,
    sageDocumentUploadsEnabled: true,
    sageMaxInputChars: 10000,
    sageMonthlyCredits: 4500,
    sagePostContextEnabled: true,
    slug: "premium-yearly",
    subscriptionBadgeEnabled: true,
    tier: PlanTier.PREMIUM,
    toolLimits: {
      SAGE: { generationsPerDay: 150, maxInputChars: 10000, monthlyCredits: 4500 },
    },
  },
];

async function main() {
  for (const seed of planSeeds) {
    let providerPriceId: string | null = null;

    if (shouldSyncPaystack && seed.paystackInterval) {
      try {
        const existingDbPlan = await prisma.plan.findUnique({
          where: { slug: seed.slug },
          select: { providerPriceId: true },
        });

        if (existingDbPlan?.providerPriceId) {
          await updatePaystackPlan({
            amountCents: seed.priceCents,
            interval: seed.paystackInterval,
            name: seed.name,
            planCode: existingDbPlan.providerPriceId,
          });
          providerPriceId = existingDbPlan.providerPriceId;
          console.info(`Updated Paystack plan "${seed.name}" -> ${providerPriceId}`);
        } else {
          const existing = await findPaystackPlanByName(seed.name);
          const paystackPlan =
            existing ??
            (await createPaystackPlan({
              amountCents: seed.priceCents,
              interval: seed.paystackInterval,
              name: seed.name,
            }));
          providerPriceId = paystackPlan.plan_code;

          if (existing) {
            await updatePaystackPlan({
              amountCents: seed.priceCents,
              interval: seed.paystackInterval,
              name: seed.name,
              planCode: providerPriceId,
            });
          }

          console.info(`${existing ? "Found and updated" : "Created"} Paystack plan "${seed.name}" -> ${providerPriceId}`);
        }
      } catch (err) {
        console.warn(`Paystack API warning for "${seed.name}":`, err instanceof Error ? err.message : err);
      }
    }

    await prisma.plan.upsert({
      where: { slug: seed.slug },
      create: {
        currency: "NGN",
        interval: seed.interval,
        isActive: true,
        name: seed.name,
        priceCents: seed.priceCents,
        providerPriceId,
        sageBookmarkContextEnabled: seed.sageBookmarkContextEnabled,
        sageChatRetentionDays: seed.sageChatRetentionDays,
        sageDailyMessageLimit: seed.sageDailyMessageLimit,
        sageDocumentUploadsEnabled: seed.sageDocumentUploadsEnabled,
        sageMaxInputChars: seed.sageMaxInputChars,
        sageMonthlyCredits: seed.sageMonthlyCredits,
        sagePostContextEnabled: seed.sagePostContextEnabled,
        slug: seed.slug,
        subscriptionBadgeEnabled: seed.subscriptionBadgeEnabled,
        tier: seed.tier,
        toolLimits: seed.toolLimits,
      },
      update: {
        isActive: true,
        name: seed.name,
        priceCents: seed.priceCents,
        ...(providerPriceId ? { providerPriceId } : {}),
        sageBookmarkContextEnabled: seed.sageBookmarkContextEnabled,
        sageChatRetentionDays: seed.sageChatRetentionDays,
        sageDailyMessageLimit: seed.sageDailyMessageLimit,
        sageDocumentUploadsEnabled: seed.sageDocumentUploadsEnabled,
        sageMaxInputChars: seed.sageMaxInputChars,
        sageMonthlyCredits: seed.sageMonthlyCredits,
        sagePostContextEnabled: seed.sagePostContextEnabled,
        subscriptionBadgeEnabled: seed.subscriptionBadgeEnabled,
        tier: seed.tier,
        toolLimits: seed.toolLimits,
      },
    });
    console.info(`Upserted Plan row "${seed.slug}".`);
  }
}

main()
  .catch((error) => {
    console.error("Billing plan seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
