import "dotenv/config";

import { PlanTier, BillingInterval } from "../app/generated/prisma/client";
import prisma from "../lib/prisma";
import { createPaystackPlan, findPaystackPlanByName } from "../lib/paystack";

// Numeric limits below are a starting point matching the qualitative claims
// already shown on the pricing page (Free: "Limited"/"Not included", Pro:
// "More"/"Limited", Premium: "Expanded"/"Included"). Tune by editing this
// file and re-running the script — it's a safe upsert, not a one-shot.
const planSeeds = [
  {
    slug: "free-monthly",
    name: "Studora Free",
    tier: PlanTier.FREE,
    priceCents: 0,
    paystackInterval: null,
    toolLimits: {
      QUIZ_GENERATOR: { generationsPerDay: 5, maxInputChars: 4000, maxQuestions: 10 },
      AI_NOTE_SUMMARIZER: { generationsPerDay: 5, maxInputChars: 4000 },
      ASSIGNMENT_ANALYZER: { generationsPerDay: 0, maxInputChars: 4000 },
      FLASHCARD_GENERATOR: { generationsPerDay: 5, maxInputChars: 4000, maxQuestions: 10 },
      PDF_CHAT: { generationsPerDay: 5 },
    },
  },
  {
    slug: "pro-monthly",
    name: "Studora Pro",
    tier: PlanTier.PRO,
    priceCents: 150_000,
    paystackInterval: "monthly" as const,
    toolLimits: {
      QUIZ_GENERATOR: { generationsPerDay: 15, maxInputChars: 8000, maxQuestions: 20 },
      AI_NOTE_SUMMARIZER: { generationsPerDay: 15, maxInputChars: 8000 },
      ASSIGNMENT_ANALYZER: { generationsPerDay: 5, maxInputChars: 5000 },
      FLASHCARD_GENERATOR: { generationsPerDay: 15, maxInputChars: 8000, maxQuestions: 20 },
      PDF_CHAT: { generationsPerDay: 20 },
    },
  },
  {
    slug: "premium-monthly",
    name: "Studora Premium",
    tier: PlanTier.PREMIUM,
    priceCents: 350_000,
    paystackInterval: "monthly" as const,
    toolLimits: {
      QUIZ_GENERATOR: { generationsPerDay: 20, maxInputChars: 8000, maxQuestions: 30 },
      AI_NOTE_SUMMARIZER: { generationsPerDay: 20, maxInputChars: 10000 },
      ASSIGNMENT_ANALYZER: { generationsPerDay: 20, maxInputChars: 5000 },
      FLASHCARD_GENERATOR: { generationsPerDay: 20, maxInputChars: 8000, maxQuestions: 30 },
      PDF_CHAT: { generationsPerDay: 50 },
    },
  },
];

async function main() {
  for (const seed of planSeeds) {
    let providerPriceId: string | null = null;

    if (seed.paystackInterval) {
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
