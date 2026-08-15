import {
  ChatRole,
  Prisma,
  ToolKey,
  ToolSessionStatus,
  ToolTier,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { buildSageChatTitle, shouldReplaceSageTitle } from "@/lib/sage-chat-title";
import { enforceSageRetentionAndGetExpiry } from "@/lib/sage-retention";

type CreateTemporarySageSessionOptions = {
  fileName: string;
  pageCount: number | null;
  sessionId?: string;
  temporaryContextId: string;
  userId: string;
};

export async function createTemporarySageSession({
  fileName,
  pageCount,
  sessionId,
  temporaryContextId,
  userId,
}: CreateTemporarySageSessionOptions) {
  const tool = await prisma.tool.upsert({
    where: { key: ToolKey.SAGE },
    update: { isEnabled: true },
    create: {
      key: ToolKey.SAGE,
      name: "Sage",
      description: "Chat, get quizzed, or get a summary from prepared resources.",
      tier: ToolTier.PRO,
    },
  });

  return prisma.sageChatSession.create({
    data: {
      id: sessionId,
      documentTitle: fileName,
      expiresAt: await enforceSageRetentionAndGetExpiry(userId),
      pageCount,
      toolSession: {
        create: {
          input: {
            temporaryPdf: {
              contextId: temporaryContextId,
              fileName,
              pageCount,
            },
          },
          isSaved: true,
          status: ToolSessionStatus.RUNNING,
          title: "New chat",
          toolId: tool.id,
          userId,
        },
      },
    },
    select: { id: true },
  });
}

export async function persistTemporarySageTurn({
  assistantText,
  citations = null,
  message,
  model,
  sessionId,
  fileName,
  temporaryContextId,
  userId,
}: {
  assistantText: string;
  citations?: unknown;
  message: string;
  model: string;
  sessionId: string;
  fileName: string;
  temporaryContextId: string;
  userId: string;
}) {
  let session = await prisma.sageChatSession.findFirst({
    where: {
      id: sessionId,
      toolSession: { deletedAt: null, userId },
    },
    select: { id: true, toolSessionId: true, toolSession: { select: { title: true } } },
  });

  if (!session) {
    const created = await createTemporarySageSession({
      fileName,
      pageCount: null,
      sessionId,
      temporaryContextId,
      userId,
    });
    session = await prisma.sageChatSession.findUnique({
      where: { id: created.id },
      select: { id: true, toolSessionId: true, toolSession: { select: { title: true } } },
    });
    if (!session) return null;
  }

  const userMessage = await prisma.sageChatMessage.create({
    data: {
      content: message,
      sageChatSessionId: session.id,
      role: ChatRole.USER,
    },
    select: { id: true },
  });

  const assistantMessage = await prisma.sageChatMessage.create({
    data: {
      citations: citations as Prisma.InputJsonValue,
      content: assistantText,
      sageChatSessionId: session.id,
      role: ChatRole.ASSISTANT,
    },
    select: { id: true },
  });

  const now = new Date();
  await Promise.all([
    prisma.toolSession.update({
      where: { id: session.toolSessionId },
      data: {
        completedAt: now,
        output: { lastAnswer: assistantText, model },
        status: ToolSessionStatus.COMPLETED,
        ...(shouldReplaceSageTitle(session.toolSession.title)
          ? { title: buildSageChatTitle(message) }
          : {}),
      },
    }),
    prisma.sageChatSession.update({
      where: { id: session.id },
      data: { updatedAt: now },
    }),
  ]);

  return {
    assistantMessageId: assistantMessage.id,
    userMessageId: userMessage.id,
  };
}
