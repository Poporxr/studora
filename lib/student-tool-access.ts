import {
  ChatRole,
  PlanTier,
  SageCreditEventType,
  ToolKey,
  type Plan,
  type User,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getEntitledSubscription } from "@/lib/subscription";

type SageFeature = "general" | "document" | "post" | "bookmark";

type SageLimits = {
  generationsPerDay: number;
  maxInputChars: number;
  monthlyCredits: number;
};

type SageAccessResult = {
  allowed: boolean;
  credits?: {
    cost: number;
    monthly: number;
    remaining: number;
    used: number;
  };
  error?: string;
  limits: SageLimits;
};

const defaultSageLimits: SageLimits = {
  generationsPerDay: 10,
  maxInputChars: 1000,
  monthlyCredits: 300,
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPositiveInt(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;
}

function getSageToolLimitsFromPlan(plan: Pick<Plan, "toolLimits"> | null | undefined) {
  if (!isObject(plan?.toolLimits)) return {};

  const toolLimits =
    plan.toolLimits[ToolKey.SAGE] ??
    plan.toolLimits.sage ??
    plan.toolLimits.SAGE_AI;

  if (!isObject(toolLimits)) return {};

  return {
    generationsPerDay:
      readPositiveInt(toolLimits.generationsPerDay) ??
      readPositiveInt(toolLimits.messagesPerDay) ??
      undefined,
    maxInputChars: readPositiveInt(toolLimits.maxInputChars) ?? undefined,
    monthlyCredits: readPositiveInt(toolLimits.monthlyCredits) ?? undefined,
  };
}

function getCurrentPeriod(now = new Date()) {
  const periodKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const resetAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));

  return { periodKey, resetAt };
}

function sageCreditCost(feature: SageFeature) {
  if (feature === "document") return 5;
  if (feature === "post" || feature === "bookmark") return 2;
  return 1;
}

async function getSagePlan(userId: string) {
  const subscription = await getEntitledSubscription(userId);
  if (subscription?.plan) return subscription.plan;

  return prisma.plan.findFirst({
    where: { isActive: true, tier: PlanTier.FREE },
    orderBy: { priceCents: "asc" },
  });
}

function getSageLimitsFromPlan(plan: Plan | null | undefined): SageLimits {
  const configuredLimits = getSageToolLimitsFromPlan(plan);

  return {
    generationsPerDay:
      plan?.sageDailyMessageLimit ??
      configuredLimits.generationsPerDay ??
      defaultSageLimits.generationsPerDay,
    maxInputChars:
      plan?.sageMaxInputChars ??
      configuredLimits.maxInputChars ??
      defaultSageLimits.maxInputChars,
    monthlyCredits:
      plan?.sageMonthlyCredits ??
      configuredLimits.monthlyCredits ??
      defaultSageLimits.monthlyCredits,
  };
}

async function consumeSageCredits({
  cost,
  feature,
  monthlyCredits,
  userId,
}: {
  cost: number;
  feature: SageFeature;
  monthlyCredits: number;
  userId: string;
}) {
  const { periodKey, resetAt } = getCurrentPeriod();

  return prisma.$transaction(async (tx) => {
    const existing = await tx.sageCreditBalance.findUnique({
      where: { userId },
    });

    let balance =
      existing && existing.periodKey === periodKey
        ? existing
        : await tx.sageCreditBalance.upsert({
            where: { userId },
            create: {
              monthlyCredits,
              periodKey,
              resetAt,
              userId,
            },
            update: {
              monthlyCredits,
              periodKey,
              resetAt,
              usedCredits: 0,
            },
          });

    if (!existing || existing.periodKey !== periodKey || existing.monthlyCredits !== monthlyCredits) {
      if (existing && existing.periodKey === periodKey && existing.monthlyCredits !== monthlyCredits) {
        balance = await tx.sageCreditBalance.update({
          where: { userId },
          data: { monthlyCredits },
        });
      }

      await tx.sageCreditEvent.create({
        data: {
          credits: monthlyCredits,
          feature: "monthly_allowance",
          periodKey,
          type: SageCreditEventType.GRANT,
          userId,
        },
      });
    }

    if (balance.usedCredits + cost > balance.monthlyCredits) {
      return {
        allowed: false,
        monthly: balance.monthlyCredits,
        remaining: Math.max(0, balance.monthlyCredits - balance.usedCredits),
        used: balance.usedCredits,
      };
    }

    const updated = await tx.sageCreditBalance.update({
      where: { userId },
      data: { usedCredits: { increment: cost } },
    });

    await tx.sageCreditEvent.create({
      data: {
        credits: -cost,
        feature,
        periodKey,
        type: SageCreditEventType.CONSUME,
        userId,
      },
    });

    return {
      allowed: true,
      monthly: updated.monthlyCredits,
      remaining: updated.monthlyCredits - updated.usedCredits,
      used: updated.usedCredits,
    };
  });
}

export async function checkSageAccess({
  feature = "general",
  inputChars,
  user,
}: {
  feature?: SageFeature;
  inputChars: number;
  user: Pick<User, "id">;
}): Promise<SageAccessResult> {
  const plan = await getSagePlan(user.id);
  const limits = getSageLimitsFromPlan(plan);

  if (inputChars > limits.maxInputChars) {
    return {
      allowed: false,
      error: `Messages to Sage are limited to ${limits.maxInputChars.toLocaleString()} characters.`,
      limits,
    };
  }

  if (feature === "document" && !plan?.sageDocumentUploadsEnabled) {
    return {
      allowed: false,
      error: "Document access in Sage is included with paid plans.",
      limits,
    };
  }
  if (feature === "post" && !plan?.sagePostContextEnabled) {
    return {
      allowed: false,
      error: "Asking Sage about posts is included with paid plans.",
      limits,
    };
  }
  if (feature === "bookmark" && !plan?.sageBookmarkContextEnabled) {
    return {
      allowed: false,
      error: "Opening bookmarks in Sage is included with paid plans.",
      limits,
    };
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const messagesToday = await prisma.sageChatMessage.count({
    where: {
      createdAt: { gte: startOfDay },
      role: ChatRole.USER,
      sageChatSession: {
        toolSession: { deletedAt: null, userId: user.id },
      },
    },
  });

  if (messagesToday >= limits.generationsPerDay) {
    return {
      allowed: false,
      error: `Daily Sage message limit reached. Your plan includes ${limits.generationsPerDay} messages per day.`,
      limits,
    };
  }

  const cost = sageCreditCost(feature);
  const credits = await consumeSageCredits({
    cost,
    feature,
    monthlyCredits: limits.monthlyCredits,
    userId: user.id,
  });

  if (!credits.allowed) {
    return {
      allowed: false,
      credits: { cost, ...credits },
      error: "Monthly Sage credits are finished for this plan.",
      limits,
    };
  }

  return {
    allowed: true,
    credits: { cost, ...credits },
    limits,
  };
}

export async function checkSageFeatureAccess({
  feature,
  user,
}: {
  feature: Exclude<SageFeature, "general">;
  user: Pick<User, "id">;
}) {
  const plan = await getSagePlan(user.id);
  const limits = getSageLimitsFromPlan(plan);

  if (feature === "document" && !plan?.sageDocumentUploadsEnabled) {
    return {
      allowed: false,
      error: "Document uploads and resource chats in Sage are included with paid plans.",
      limits,
    };
  }
  if (feature === "post" && !plan?.sagePostContextEnabled) {
    return {
      allowed: false,
      error: "Asking Sage about posts is included with paid plans.",
      limits,
    };
  }

  return { allowed: true, limits };
}
