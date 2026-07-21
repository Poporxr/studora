import {
  ChatRole,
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
const defaultAiSummarizerLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 10000,
  maxQuestions: 0,
};
const defaultAssignmentAnalyzerLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 5000,
  maxQuestions: 0,
};
const defaultFlashcardGeneratorLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 20,
  maxInputChars: 8000,
  maxQuestions: 30,
};
// Deliberately generous — Sage is a conversation, not a one-shot generation,
// so "generations" here means messages sent, not sessions started. This is
// the enforcement choke-point for future subscription tiers: tightening
// access later is a matter of setting a lower `PDF_CHAT.generationsPerDay`
// in a Plan's `toolLimits` JSON, not writing new code.
const defaultSageLimits: Required<ToolLimitConfig> = {
  generationsPerDay: 200,
  maxInputChars: 1000,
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

export async function checkAiNoteSummarizerAccess({
  inputChars,
  user,
}: {
  inputChars: number;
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
    ToolKey.AI_NOTE_SUMMARIZER,
  );
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay:
      configuredLimits.generationsPerDay ??
      defaultAiSummarizerLimits.generationsPerDay,
    maxInputChars:
      configuredLimits.maxInputChars ?? defaultAiSummarizerLimits.maxInputChars,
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
  inputChars,
  user,
}: {
  inputChars: number;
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
  const configuredLimits = getToolLimitsFromPlan(subscription?.plan, ToolKey.PDF_CHAT);
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay: configuredLimits.generationsPerDay ?? defaultSageLimits.generationsPerDay,
    maxInputChars: configuredLimits.maxInputChars ?? defaultSageLimits.maxInputChars,
    maxQuestions: defaultSageLimits.maxQuestions,
  };

  if (inputChars > limits.maxInputChars) {
    return {
      allowed: false,
      error: `Messages to Sage are limited to ${limits.maxInputChars.toLocaleString()} characters.`,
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

  return {
    allowed: true,
    limits,
  };
}

export async function checkAssignmentAnalyzerAccess({
  inputChars,
  user,
}: {
  inputChars: number;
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
    ToolKey.ASSIGNMENT_ANALYZER,
  );
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay:
      configuredLimits.generationsPerDay ??
      defaultAssignmentAnalyzerLimits.generationsPerDay,
    maxInputChars:
      configuredLimits.maxInputChars ??
      defaultAssignmentAnalyzerLimits.maxInputChars,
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
    ToolKey.FLASHCARD_GENERATOR,
  );
  const limits: Required<ToolLimitConfig> = {
    generationsPerDay:
      configuredLimits.generationsPerDay ??
      defaultFlashcardGeneratorLimits.generationsPerDay,
    maxInputChars:
      configuredLimits.maxInputChars ??
      defaultFlashcardGeneratorLimits.maxInputChars,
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
