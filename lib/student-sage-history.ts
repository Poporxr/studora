import { ChatRole, Prisma, ToolKey } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import type { StudentSageChatSavedItem } from "@/app/(student)/student/_components/tools/sage/student-sage-saved-data";

const SageChatInclude = {
  messages: {
    orderBy: { createdAt: "asc" },
    select: {
      content: true,
      role: true,
    },
  },
  toolSession: {
    include: {
      uploadedDocument: {
        select: {
          fileName: true,
          resourceFiles: {
            take: 1,
            select: {
              pageCount: true,
              resource: {
                select: {
                  course: {
                    select: {
                      code: true,
                    },
                  },
                  id: true,
                  title: true,
                },
              },
              sizeBytes: true,
            },
          },
          sizeBytes: true,
        },
      },
    },
  },
} satisfies Prisma.SageChatSessionInclude;

type SageChatWithRelations = Prisma.SageChatSessionGetPayload<{
  include: typeof SageChatInclude;
}>;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatFileSize(value: number | null | undefined) {
  if (!value || value <= 0) return "PDF";

  if (value >= 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(value / 1024))} KB`;
}

function getInputResource(session: SageChatWithRelations) {
  const input = session.toolSession.input;

  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  const resource = input.resource;

  if (typeof resource !== "object" || resource === null || Array.isArray(resource)) {
    return null;
  }

  return resource as Record<string, unknown>;
}

function getString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function makeSummary(messages: SageChatWithRelations["messages"]) {
  const latestAiMessage = [...messages]
    .reverse()
    .find((message) => message.role === ChatRole.ASSISTANT);

  if (!latestAiMessage) {
    return "No assistant response has been saved for this chat yet.";
  }

  return latestAiMessage.content.length > 180
    ? `${latestAiMessage.content.slice(0, 180).trim()}...`
    : latestAiMessage.content;
}

function mapSageChat(session: SageChatWithRelations): StudentSageChatSavedItem {
  const resource = getInputResource(session);
  const file = session.toolSession.uploadedDocument?.resourceFiles[0] ?? null;
  const pdfName =
    session.toolSession.uploadedDocument?.fileName ||
    getString(resource?.fileName, "Prepared PDF");
  const questionCount = session.messages.filter(
    (message) => message.role === ChatRole.USER,
  ).length;
  const course = file?.resource.course?.code ?? "PDF";

  return {
    id: session.id,
    title:
      session.toolSession.title ||
      session.documentTitle ||
      file?.resource.title ||
      getString(resource?.title, "Sage"),
    pdfName,
    pdfSize: formatFileSize(file?.sizeBytes ?? session.toolSession.uploadedDocument?.sizeBytes),
    course,
    createdAt: formatDate(session.updatedAt),
    questionCount,
    status: session.toolSession.isSaved ? "Saved" : "Completed",
    summary: makeSummary(session.messages),
    messages: session.messages.map((message) => ({
      role: message.role === ChatRole.USER ? "student" : "ai",
      text: message.content,
    })),
    suggestedActions: [
      "Review the questions you asked and turn weak areas into revision notes.",
      "Ask a follow-up question from the same resource if anything is still unclear.",
      "Ask Sage for a summary, practice questions, or flashcards when you need a different study format.",
    ],
    continueHref: `/student/sage?sessionId=${session.id}`,
  };
}

export async function getStudentSageChatHistory(userId: string) {
  const sessions = await prisma.sageChatSession.findMany({
    where: {
      messages: { some: {} },
      toolSession: {
        deletedAt: null,
        tool: { key: ToolKey.SAGE },
        userId,
      },
    },
    orderBy: { updatedAt: "desc" },
    include: SageChatInclude,
  });

  return sessions.map(mapSageChat);
}

export async function getStudentSageChatHistoryItem(userId: string, id: string) {
  const session = await prisma.sageChatSession.findFirst({
    where: {
      id,
      toolSession: {
        deletedAt: null,
        tool: { key: ToolKey.SAGE },
        userId,
      },
    },
    include: SageChatInclude,
  });

  return session ? mapSageChat(session) : null;
}
