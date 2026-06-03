import { Prisma, ToolKey } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export type StudentAiSummaryHistoryItem = {
  id: string;
  title: string;
  sourceType: "Text" | "PDF" | "Resource";
  sourceName: string;
  inputPreview: string;
  sourceContent: string;
  summaryPreview: string;
  summaryPoints: string[];
  suggestedActions: string[];
  documentSummary: {
    examFocus: string[];
    keyConcepts: Array<{
      explanation: string;
      term: string;
    }>;
    overview: string;
    revisionChecklist: string[];
    sections: Array<{
      heading: string;
      points: string[];
      summary: string;
    }>;
  } | null;
  createdAt: string;
  wordCount: string;
  status: "Saved" | "Generated";
};

const aiSummaryInclude = {
  aiSummary: true,
} satisfies Prisma.ToolSessionInclude;

type ToolSessionWithSummary = Prisma.ToolSessionGetPayload<{
  include: typeof aiSummaryInclude;
}>;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function getSourceInput(session: ToolSessionWithSummary) {
  const input = isRecord(session.input) ? session.input : {};

  return getString(input.input, "");
}

function getStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter(
        (item): item is string => typeof item === "string" && item.trim().length > 0,
      )
    : [];
}

function getDocumentSummary(output: unknown): StudentAiSummaryHistoryItem["documentSummary"] {
  if (!isRecord(output) || output.mode !== "document") {
    return null;
  }

  const sections = Array.isArray(output.sections)
    ? output.sections
        .filter(isRecord)
        .map((section) => ({
          heading: getString(section.heading, "Section"),
          points: getStringArray(section.points),
          summary: getString(section.summary, ""),
        }))
        .filter((section) => section.summary || section.points.length > 0)
    : [];
  const keyConcepts = Array.isArray(output.keyConcepts)
    ? output.keyConcepts
        .filter(isRecord)
        .map((concept) => ({
          explanation: getString(concept.explanation, ""),
          term: getString(concept.term, "Concept"),
        }))
        .filter((concept) => concept.explanation)
    : [];

  return {
    examFocus: getStringArray(output.examFocus),
    keyConcepts,
    overview: getString(output.overview, ""),
    revisionChecklist: getStringArray(output.revisionChecklist),
    sections,
  };
}

function mapSummary(
  session: ToolSessionWithSummary,
): StudentAiSummaryHistoryItem | null {
  if (!session.aiSummary) return null;

  const input = isRecord(session.input) ? session.input : {};
  const resource = isRecord(input.resource) ? input.resource : null;
  const mode = getString(input.mode, "text");
  const sourceType = mode === "resource" ? "Resource" : "Text";
  const sourceName =
    sourceType === "Resource"
      ? getString(resource?.title, "Prepared resource")
      : "Pasted notes";
  const fileName = getString(resource?.fileName, "");
  const pageCount =
    typeof resource?.pageCount === "number" ? `${resource.pageCount} pages` : "";
  const sourceContent =
    sourceType === "Resource"
      ? [fileName, pageCount].filter(Boolean).join(" - ") || sourceName
      : getSourceInput(session);
  const documentSummary = getDocumentSummary(session.output);
  const title = session.title ?? session.aiSummary.sourceTitle ?? "AI note summary";
  const wordCount = `${session.aiSummary.summary
    .split(/\s+/)
    .filter(Boolean).length.toLocaleString()} words`;

  return {
    id: session.id,
    title,
    sourceType,
    sourceName,
    inputPreview: sourceContent.slice(0, 140),
    sourceContent,
    summaryPreview: session.aiSummary.summary,
    summaryPoints: session.aiSummary.keyPoints,
    suggestedActions: session.aiSummary.actionItems,
    documentSummary,
    createdAt: formatDate(session.createdAt),
    wordCount,
    status: session.isSaved ? "Saved" : "Generated",
  };
}

export async function getStudentAiSummaryHistory(userId: string) {
  const sessions = await prisma.toolSession.findMany({
    where: {
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.AI_NOTE_SUMMARIZER,
      },
    },
    include: aiSummaryInclude,
    orderBy: { createdAt: "desc" },
  });

  return sessions
    .map((session) => mapSummary(session))
    .filter((session): session is StudentAiSummaryHistoryItem => session !== null);
}

export async function getStudentAiSummaryHistoryItem({
  historyId,
  userId,
}: {
  historyId: string;
  userId: string;
}) {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(historyId)) {
    return null;
  }

  const session = await prisma.toolSession.findFirst({
    where: {
      id: historyId,
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.AI_NOTE_SUMMARIZER,
      },
    },
    include: aiSummaryInclude,
  });

  return session ? mapSummary(session) : null;
}
