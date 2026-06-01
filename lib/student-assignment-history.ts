import { Prisma, ToolKey } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import type { AssignmentAnalysis as AssignmentAnalysisView } from "@/app/(student)/student/_components/tools/assignment-analyzer/student-assignment-analyzer-types";

export type StudentAssignmentHistoryItem = AssignmentAnalysisView & {
  id: string;
  createdAt: string;
  inputPreview: string;
};

const assignmentInclude = {
  assignment: true,
} satisfies Prisma.ToolSessionInclude;

type ToolSessionWithAssignment = Prisma.ToolSessionGetPayload<{
  include: typeof assignmentInclude;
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

function getStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function getSections(value: unknown): AssignmentAnalysisView["sections"] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!isRecord(item)) return null;

      return {
        title: getString(item.title, "Section"),
        purpose: getString(item.purpose, "Review this section carefully."),
        wordShare: getString(item.wordShare, "TBD"),
      };
    })
    .filter((item): item is AssignmentAnalysisView["sections"][number] => item !== null);
}

function getQuestionAnalyses(value: unknown): AssignmentAnalysisView["questionAnalyses"] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!isRecord(item)) return null;

      return {
        label: getString(item.label, "Question"),
        focus: getString(item.focus, "Review this question carefully."),
        approach: getString(item.approach, "Answer with a clear structure and evidence."),
        watchOut: getString(item.watchOut, "Avoid missing part of the question."),
      };
    })
    .filter(
      (item): item is NonNullable<AssignmentAnalysisView["questionAnalyses"]>[number] =>
        item !== null,
    );
}

function mapAssignment(
  session: ToolSessionWithAssignment,
): StudentAssignmentHistoryItem | null {
  if (!session.assignment) return null;

  const input = isRecord(session.input) ? session.input : {};
  const output = isRecord(session.output) ? session.output : {};
  const rubric = isRecord(session.assignment.rubric)
    ? session.assignment.rubric
    : {};
  const assignmentText = getString(input.assignmentText, "");
  const title =
    session.assignment.title ?? session.title ?? getString(output.title, "Assignment analysis");

  return {
    id: session.id,
    sessionId: session.id,
    title,
    courseCode: getString(output.courseCode, getString(input.courseCode, "Course not set")),
    wordCount: getString(output.wordCount, `${getString(input.wordCount, "1500")} words`),
    tone: getString(output.tone, "Academic") as AssignmentAnalysisView["tone"],
    detailLevel: getString(
      output.detailLevel,
      "Moderate",
    ) as AssignmentAnalysisView["detailLevel"],
    pointOfView: getString(
      output.pointOfView,
      "Third Person",
    ) as AssignmentAnalysisView["pointOfView"],
    includeReferences:
      typeof output.includeReferences === "boolean"
        ? output.includeReferences
        : Boolean(input.includeReferences),
    sections: getSections(rubric.sections),
    keyPoints: getStringArray(rubric.keyPoints),
    references: getStringArray(rubric.references),
    openingPreview: getString(rubric.openingPreview, ""),
    questionAnalyses: getQuestionAnalyses(rubric.questionAnalyses),
    feedback: session.assignment.feedback,
    strengths: session.assignment.strengths,
    improvements: session.assignment.improvements,
    estimatedGrade: session.assignment.estimatedGrade ?? undefined,
    createdAt: formatDate(session.createdAt),
    inputPreview: assignmentText.slice(0, 180),
  };
}

export async function getStudentAssignmentHistory(userId: string) {
  const sessions = await prisma.toolSession.findMany({
    where: {
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.ASSIGNMENT_ANALYZER,
      },
    },
    include: assignmentInclude,
    orderBy: { createdAt: "desc" },
  });

  return sessions
    .map((session) => mapAssignment(session))
    .filter((session): session is StudentAssignmentHistoryItem => session !== null);
}

export async function getStudentAssignmentHistoryItem({
  analysisId,
  userId,
}: {
  analysisId: string;
  userId: string;
}) {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(analysisId)) {
    return null;
  }

  const session = await prisma.toolSession.findFirst({
    where: {
      id: analysisId,
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.ASSIGNMENT_ANALYZER,
      },
    },
    include: assignmentInclude,
  });

  return session ? mapAssignment(session) : null;
}
