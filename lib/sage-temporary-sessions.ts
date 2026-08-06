import {
  ChatRole,
  Prisma,
  ToolKey,
  ToolSessionStatus,
  ToolTier,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { enforceSageRetentionAndGetExpiry } from "@/lib/sage-retention";

type CreateTemporarySageSessionOptions = {
  fileName: string;
  pageCount: number | null;
  temporaryContextId: string;
  userId: string;
};

export async function createTemporarySageSession({
  fileName,
  pageCount,
  temporaryContextId,
  userId,
}: CreateTemporarySageSessionOptions) {
  const tool = await prisma.tool.upsert({
    where: { key: ToolKey.PDF_CHAT },
    update: { isEnabled: true },
    create: {
      key: ToolKey.PDF_CHAT,
      name: "Sage",
      description: "Chat, get quizzed, or get a summary from prepared resources.",
      tier: ToolTier.PRO,
    },
  });

  return prisma.pdfChatSession.create({
    data: {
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
          title: fileName,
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
  userId,
}: {
  assistantText: string;
  citations?: unknown;
  message: string;
  model: string;
  sessionId: string;
  userId: string;
}) {
  const session = await prisma.pdfChatSession.findFirst({
    where: {
      id: sessionId,
      toolSession: { deletedAt: null, userId },
    },
    select: { id: true, toolSessionId: true },
  });

  if (!session) {
    return null;
  }

  const userMessage = await prisma.pdfChatMessage.create({
    data: {
      content: message,
      pdfChatSessionId: session.id,
      role: ChatRole.USER,
    },
    select: { id: true },
  });

  const assistantMessage = await prisma.pdfChatMessage.create({
    data: {
      citations: citations as Prisma.InputJsonValue,
      content: assistantText,
      pdfChatSessionId: session.id,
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
      },
    }),
    prisma.pdfChatSession.update({
      where: { id: session.id },
      data: { updatedAt: now },
    }),
  ]);

  return {
    assistantMessageId: assistantMessage.id,
    userMessageId: userMessage.id,
  };
}
