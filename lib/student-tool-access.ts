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

type ToolLimitConfig = {
  generationsPerDay?: number;
  maxInputChars?: number;
  maxQuestions?: number;
  monthlyCredits?: number;
};

type ToolAccessResult = {
  allowed: boolean;
  credits?: {
    cost: number;
    monthly: number;
    remaining: number;
    used: number;
  };
  error?: string;
  limits: Required<ToolLimitConfig>;
};

type SageFeature = "general" | "document" | "post" | "bookmark";

const defaultQuizGeneratorLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 8000,
  monthlyCredits: 0,
  maxQuestions: 30,
};
const defaultAiSummarizerLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 10000,
  monthlyCredits: 0,
  maxQuestions: 0,
};
const defaultAssignmentAnalyzerLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 5000,
  monthlyCredits: 0,
  maxQuestions: 0,
};
const defaultFlashcardGeneratorLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 8000,
  monthlyCredits: 0,
  maxQuestions: 30,
};
// Deliberately generous — Sage is a conversation, not a one-shot generation,
// so "generations" here means messages sent, not sessions started. This is
// the enforcement choke-point for future subscription tiers: tightening
// access later is a matter of setting a lower `PDF_CHAT.generationsPerDay`
// in a Plan's `toolLimits` JSON, not writing new code.
const defaultSageLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 10,
  maxInputChars: 1000,
  monthlyCredits: 300,
  maxQuestions: 0,
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readPositiveInt(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : null;
}

function getToolLimitsFromPlan(
  plan: Pick<Plan, "toolLimits"> | null | undefined,
  toolKey: ToolKey,
) {
  if (!isObject(plan?.toolLimits)) {
    return {};
  }

  const toolLimits =
    plan.toolLimits[toolKey] ??
    plan.toolLimits[toolKey.toLowerCase()] ??
    plan.toolLimits.SAGE_AI ??
    plan.toolLimits.sage ??
    plan.toolLimits.quizGenerator;

  if (!isObject(toolLimits)) {
    return {};
  }

  return {
    generationsPerDay:
      readPositiveInt(toolLimits.generationsPerDay) ??
      readPositiveInt(toolLimits.messagesPerDay) ??
      undefined,
    maxInputChars: readPositiveInt(toolLimits.maxInputChars) ?? undefined,
    monthlyCredits: readPositiveInt(toolLimits.monthlyCredits) ?? undefined,
    maxQuestions: readPositiveInt(toolLimits.maxQuestions) ?? undefined,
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

  const freePlan = await prisma.plan.findFirst({
    where: { isActive: true, tier: PlanTier.FREE },
    orderBy: { priceCents: "asc" },
  });

  return freePlan;
}

function getSageLimitsFromPlan(plan: Plan | null | undefined) {
  const configuredLimits = getToolLimitsFromPlan(plan, ToolKey.PDF_CHAT);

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
    maxQuestions: defaultSageLimits.maxQuestions,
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

export async function checkQuizGeneratorAccess({
  inputChars,
  questionCount,
  user,
}: {
  inputChars: number;
  questionCount: number;
  user: Pick<User, "id">;
}): Promise<ToolAccessResult> {
  const subscription = await getEntitledSubscription(user.id);
  const configuredLimits = getToolLimitsFromPlan(
    subscription?.plan,
    ToolKey.QUIZ_GENERATOR,
  );
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay:
      configuredLimits.generationsPerDay ??
      defaultQuizGeneratorLimits.generationsPerDay,
    maxInputChars:
      configuredLimits.maxInputChars ?? defaultQuizGeneratorLimits.maxInputChars,
    monthlyCredits: defaultQuizGeneratorLimits.monthlyCredits,
    maxQuestions:
      configuredLimits.maxQuestions ?? defaultQuizGeneratorLimits.maxQuestions,
  };

  if (inputChars > limits.maxInputChars) {
    return {
      allowed: false,
      error: `This plan supports up to ${limits.maxInputChars.toLocaleString()} characters per quiz.`,
      limits,
    };
  }

  if (questionCount > limits.maxQuestions) {
    return {
      allowed: false,
      error: `This plan supports up to ${limits.maxQuestions} questions per quiz.`,
      limits,
    };
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const generationsToday = await prisma.toolSession.count({
    where: {
      userId: user.id,
      tool: { key: ToolKey.QUIZ_GENERATOR },
      createdAt: { gte: startOfDay },
      deletedAt: null,
    },
  });

  if (generationsToday >= limits.generationsPerDay) {
    return {
      allowed: false,
      error: `Daily quiz generation limit reached. Your plan includes ${limits.generationsPerDay} generations per day.`,
      limits,
    };
  }

  return {
    allowed: true,
    limits,
  };
}

export async function checkAiNoteSummarizerAccess({
  inputChars,
  user,
}: {
  inputChars: number;
  user: Pick<User, "id">;
}): Promise<ToolAccessResult> {
  const subscription = await getEntitledSubscription(user.id);
  const configuredLimits = getToolLimitsFromPlan(
    subscription?.plan,
    ToolKey.AI_NOTE_SUMMARIZER,
  );
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay:
      configuredLimits.generationsPerDay ??
      defaultAiSummarizerLimits.generationsPerDay,
    maxInputChars:
      configuredLimits.maxInputChars ?? defaultAiSummarizerLimits.maxInputChars,
    monthlyCredits: defaultAiSummarizerLimits.monthlyCredits,
    maxQuestions: defaultAiSummarizerLimits.maxQuestions,
  };

  if (inputChars > limits.maxInputChars) {
    return {
      allowed: false,
      error: `This plan supports up to ${limits.maxInputChars.toLocaleString()} characters per summary.`,
      limits,
    };
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const generationsToday = await prisma.toolSession.count({
    where: {
      userId: user.id,
      tool: { key: ToolKey.AI_NOTE_SUMMARIZER },
      createdAt: { gte: startOfDay },
      deletedAt: null,
    },
  });

  if (generationsToday >= limits.generationsPerDay) {
    return {
      allowed: false,
      error: `Daily summary limit reached. Your plan includes ${limits.generationsPerDay} summaries per day.`,
      limits,
    };
  }

  return {
    allowed: true,
    limits,
  };
}

export async function checkSageAccess({
  feature = "general",
  inputChars,
  user,
}: {
  feature?: SageFeature;
  inputChars: number;
  user: Pick<User, "id">;
}): Promise<ToolAccessResult> {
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

  const messagesToday = await prisma.pdfChatMessage.count({
    where: {
      role: ChatRole.USER,
      pdfChatSession: { toolSession: { userId: user.id, deletedAt: null } },
      createdAt: { gte: startOfDay },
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

export async function checkAssignmentAnalyzerAccess({
  inputChars,
  user,
}: {
  inputChars: number;
  user: Pick<User, "id">;
}): Promise<ToolAccessResult> {
  const subscription = await getEntitledSubscription(user.id);
  const configuredLimits = getToolLimitsFromPlan(
    subscription?.plan,
    ToolKey.ASSIGNMENT_ANALYZER,
  );
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay:
      configuredLimits.generationsPerDay ??
      defaultAssignmentAnalyzerLimits.generationsPerDay,
    maxInputChars:
      configuredLimits.maxInputChars ??
      defaultAssignmentAnalyzerLimits.maxInputChars,
    monthlyCredits: defaultAssignmentAnalyzerLimits.monthlyCredits,
    maxQuestions: defaultAssignmentAnalyzerLimits.maxQuestions,
  };

  if (inputChars > limits.maxInputChars) {
    return {
      allowed: false,
      error: `This plan supports up to ${limits.maxInputChars.toLocaleString()} characters per assignment analysis.`,
      limits,
    };
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const generationsToday = await prisma.toolSession.count({
    where: {
      userId: user.id,
      tool: { key: ToolKey.ASSIGNMENT_ANALYZER },
      createdAt: { gte: startOfDay },
      deletedAt: null,
    },
  });

  if (generationsToday >= limits.generationsPerDay) {
    return {
      allowed: false,
      error: `Daily assignment analysis limit reached. Your plan includes ${limits.generationsPerDay} analyses per day.`,
      limits,
    };
  }

  return {
    allowed: true,
    limits,
  };
}

export async function checkFlashcardGeneratorAccess({
  cardCount,
  inputChars,
  user,
}: {
  cardCount: number;
  inputChars: number;
  user: Pick<User, "id">;
}): Promise<ToolAccessResult> {
  const subscription = await getEntitledSubscription(user.id);
  const configuredLimits = getToolLimitsFromPlan(
    subscription?.plan,
    ToolKey.FLASHCARD_GENERATOR,
  );
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay:
      configuredLimits.generationsPerDay ??
      defaultFlashcardGeneratorLimits.generationsPerDay,
    maxInputChars:
      configuredLimits.maxInputChars ??
      defaultFlashcardGeneratorLimits.maxInputChars,
    monthlyCredits: defaultFlashcardGeneratorLimits.monthlyCredits,
    maxQuestions:
      configuredLimits.maxQuestions ??
      defaultFlashcardGeneratorLimits.maxQuestions,
  };

  if (inputChars > limits.maxInputChars) {
    return {
      allowed: false,
      error: `This plan supports up to ${limits.maxInputChars.toLocaleString()} characters per flashcard deck.`,
      limits,
    };
  }

  if (cardCount > limits.maxQuestions) {
    return {
      allowed: false,
      error: `This plan supports up to ${limits.maxQuestions} flashcards per deck.`,
      limits,
    };
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const generationsToday = await prisma.toolSession.count({
    where: {
      userId: user.id,
      tool: { key: ToolKey.FLASHCARD_GENERATOR },
      createdAt: { gte: startOfDay },
      deletedAt: null,
    },
  });

  if (generationsToday >= limits.generationsPerDay) {
    return {
      allowed: false,
      error: `Daily flashcard generation limit reached. Your plan includes ${limits.generationsPerDay} decks per day.`,
      limits,
    };
  }

  return {
    allowed: true,
    limits,
  };
}
