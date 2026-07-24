import "dotenv/config";

import { PlanTier, BillingInterval } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { createPaystackPlan, findPaystackPlanByName } from "../lib/paystack";

// Clean, authoritative billing plan seeds.
const validSlugs = ["free-monthly", "pro-monthly", "premium-monthly"];

const planSeeds = [
  {
    slug: "free-monthly",
    name: "Studora Free",
    tier: PlanTier.FREE,
    priceCents: 0,
    paystackInterval: null,
    toolLimits: {
      SAGE_AI: { messagesPerDay: 5, maxInputChars: 2000, maxDocumentPages: 5 },
    },
  },
  {
    slug: "pro-monthly",
    name: "Studora Pro",
    tier: PlanTier.PRO,
    priceCents: 250_000, // ₦2,500/month
    paystackInterval: "monthly" as const,
    toolLimits: {
      SAGE_AI: { messagesPerDay: 50, maxInputChars: 6000, maxDocumentPages: 30 },
    },
  },
  {
    slug: "premium-monthly",
    name: "Studora Premium",
    tier: PlanTier.PREMIUM,
    priceCents: 500_000, // ₦5,000/month
    paystackInterval: "monthly" as const,
    toolLimits: {
      SAGE_AI: { messagesPerDay: 200, maxInputChars: 10000, maxDocumentPages: 100 },
    },
  },
];

async function main() {
  console.info("Starting database pricing models purge & clean reseed...");

  // 1. Find all obsolete plans not in validSlugs
  const obsoletePlans = await prisma.plan.findMany({
    where: {
      slug: { notIn: validSlugs },
    },
    select: { id: true, slug: true, name: true },
  });

  if (obsoletePlans.length > 0) {
    console.info(`Found ${obsoletePlans.length} obsolete plan(s) to remove: ${obsoletePlans.map(p => p.slug).join(", ")}`);
    const obsoleteIds = obsoletePlans.map(p => p.id);

    // Delete subscriptions linked to obsolete plans
    const deletedSubs = await prisma.subscription.deleteMany({
      where: { planId: { in: obsoleteIds } },
    });
    console.info(`Deleted ${deletedSubs.count} subscription(s) linked to obsolete plans.`);

    // Delete obsolete plan records
    const deletedPlans = await prisma.plan.deleteMany({
      where: { id: { in: obsoleteIds } },
    });
    console.info(`Deleted ${deletedPlans.count} obsolete plan record(s).`);
  } else {
    console.info("No obsolete plan records found.");
  }

  // 2. Upsert valid plans
  for (const seed of planSeeds) {
    let providerPriceId: string | null = null;

    if (seed.paystackInterval) {
      try {
        const existing = await findPaystackPlanByName(seed.name);
        const paystackPlan =
          existing ??
          (await createPaystackPlan({
            name: seed.name,
            amountCents: seed.priceCents,
            interval: seed.paystackInterval,
          }));
        providerPriceId = paystackPlan.plan_code;
        console.info(
          `${existing ? "Found" : "Created"} Paystack plan "${seed.name}" → ${providerPriceId}`,
        );
      } catch (err) {
        console.warn(`Paystack API warning for "${seed.name}":`, err instanceof Error ? err.message : err);
      }
    }

    await prisma.plan.upsert({
      where: { slug: seed.slug },
      create: {
        slug: seed.slug,
        name: seed.name,
        tier: seed.tier,
        interval: BillingInterval.MONTHLY,
        priceCents: seed.priceCents,
        currency: "NGN",
        toolLimits: seed.toolLimits,
        providerPriceId,
        isActive: true,
      },
      update: {
        name: seed.name,
        tier: seed.tier,
        priceCents: seed.priceCents,
        toolLimits: seed.toolLimits,
        providerPriceId,
        isActive: true,
      },
    });
    console.info(`Successfully upserted plan "${seed.slug}".`);
  }

  console.info("Purge & reseed completed successfully.");
}

main()
  .catch((error) => {
    console.error("Purge and reseed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
