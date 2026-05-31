import {
  SubscriptionStatus,
  ToolKey,
  type Plan,
  type User,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

type ToolLimitConfig = {
  generationsPerDay?: number;
  maxInputChars?: number;
  maxQuestions?: number;
};

type ToolAccessResult = {
  allowed: boolean;
  error?: string;
  limits: Required<ToolLimitConfig>;
};

const defaultQuizGeneratorLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 8000,
  maxQuestions: 30,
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
    plan.toolLimits.quizGenerator;

  if (!isObject(toolLimits)) {
    return {};
  }

  return {
    generationsPerDay: readPositiveInt(toolLimits.generationsPerDay) ?? undefined,
    maxInputChars: readPositiveInt(toolLimits.maxInputChars) ?? undefined,
    maxQuestions: readPositiveInt(toolLimits.maxQuestions) ?? undefined,
  };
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
  const subscription = await prisma.subscription.findFirst({
    where: {
      userId: user.id,
      status: {
        in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
      },
    },
    orderBy: { createdAt: "desc" },
    select: {
      plan: {
        select: {
          toolLimits: true,
        },
      },
    },
  });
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
