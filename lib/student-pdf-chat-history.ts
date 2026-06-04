import { ChatRole, Prisma, ToolKey } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import type { StudentPdfChatSavedItem } from "@/app/(student)/student/_components/tools/pdf-chat/student-pdf-chat-saved-data";

const pdfChatInclude = {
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
} satisfies Prisma.PdfChatSessionInclude;

type PdfChatWithRelations = Prisma.PdfChatSessionGetPayload<{
  include: typeof pdfChatInclude;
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

function getInputResource(session: PdfChatWithRelations) {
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

function makeSummary(messages: PdfChatWithRelations["messages"]) {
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

function mapPdfChat(session: PdfChatWithRelations): StudentPdfChatSavedItem {
  const resource = getInputResource(session);
  const file = session.toolSession.uploadedDocument?.resourceFiles[0] ?? null;
  const resourceId =
    getString(resource?.id, "") || file?.resource.id || "";
  const uploadedDocumentId = session.toolSession.uploadedDocumentId ?? "";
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
      getString(resource?.title, "PDF chat"),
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
      "Use the resource with summarizer or flashcards when you need a different study format.",
    ],
    continueHref:
      resourceId && uploadedDocumentId
        ? `/student/tools/pdf-chat?resourceId=${encodeURIComponent(resourceId)}&uploadedDocumentId=${encodeURIComponent(uploadedDocumentId)}`
        : null,
  };
}

export async function getStudentPdfChatHistory(userId: string) {
  const sessions = await prisma.pdfChatSession.findMany({
    where: {
      messages: { some: {} },
      toolSession: {
        deletedAt: null,
        tool: { key: ToolKey.PDF_CHAT },
        userId,
      },
    },
    orderBy: { updatedAt: "desc" },
    include: pdfChatInclude,
  });

  return sessions.map(mapPdfChat);
}

export async function getStudentPdfChatHistoryItem(userId: string, id: string) {
  const session = await prisma.pdfChatSession.findFirst({
    where: {
      id,
      toolSession: {
        deletedAt: null,
        tool: { key: ToolKey.PDF_CHAT },
        userId,
      },
    },
    include: pdfChatInclude,
  });

  return session ? mapPdfChat(session) : null;
}
