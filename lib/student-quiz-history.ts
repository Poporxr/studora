import { Prisma, ToolKey } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export type StudentQuizHistoryQuestion = {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  selectedAnswer: string;
  explanation: string;
};

export type StudentQuizHistorySession = {
  id: string;
  title: string;
  course: string;
  sourceType: "Text" | "PDF";
  sourceName: string;
  createdAt: string;
  difficulty: "Easy" | "Medium" | "Hard" | "Mixed";
  questionType: "Multiple Choice" | "True / False" | "Mixed";
  attempted: number;
  passed: number;
  failed: number;
  score: number;
  status: "Passed" | "Needs review" | "Unfinished";
  summary: string;
  questions: StudentQuizHistoryQuestion[];
};

const quizSessionInclude = {
  quiz: {
    include: {
      questions: {
        orderBy: { sortOrder: "asc" },
      },
    },
  },
} satisfies Prisma.ToolSessionInclude;

type ToolSessionWithQuiz = Prisma.ToolSessionGetPayload<{
  include: typeof quizSessionInclude;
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

function formatDifficulty(value: unknown): StudentQuizHistorySession["difficulty"] {
  if (value === "EASY" || value === "Easy") return "Easy";
  if (value === "MEDIUM" || value === "Medium") return "Medium";
  if (value === "HARD" || value === "Hard") return "Hard";
  return "Mixed";
}

function mapSession(
  session: ToolSessionWithQuiz,
): StudentQuizHistorySession | null {
  if (!session.quiz) return null;

  const input = isRecord(session.input) ? session.input : {};
  const output = isRecord(session.output) ? session.output : {};
  const settings = isRecord(input.settings) ? input.settings : {};
  const questionType = getString(settings.questionType, "Multiple Choice") as
    | "Multiple Choice"
    | "True / False"
    | "Mixed";
  const sourceName =
    getString(input.input, "Pasted topic or notes").slice(0, 80) ||
    "Pasted topic or notes";
  const total = session.quiz.questions.length;
  const attempted = session.quiz.questions.filter(
    (question) => question.userAnswer !== null,
  ).length;
  const passed = session.quiz.score ?? 0;
  const failed =
    session.quiz.completedAt === null
      ? 0
      : Math.max((session.quiz.maxScore ?? total) - passed, 0);
  const score =
    session.quiz.maxScore && session.quiz.maxScore > 0
      ? Math.round((passed / session.quiz.maxScore) * 100)
      : 0;
  const status =
    session.quiz.completedAt === null
      ? "Unfinished"
      : score >= 50
        ? "Passed"
        : "Needs review";

  return {
    id: session.id,
    title: session.quiz.title,
    course: "General",
    sourceType: "Text",
    sourceName,
    createdAt: formatDate(session.createdAt),
    difficulty: formatDifficulty(output.difficulty ?? session.quiz.difficulty),
    questionType,
    attempted,
    passed,
    failed,
    score,
    status,
    summary: getString(output.summary, "Generated quiz practice session."),
    questions: session.quiz.questions.map((question) => {
      const options = Array.isArray(question.options)
        ? question.options.filter(
            (option): option is string => typeof option === "string",
          )
        : [];

      return {
        id: question.id,
        question: question.prompt,
        options,
        correctAnswer: question.correctAnswer ?? "",
        selectedAnswer: question.userAnswer ?? "Not answered",
        explanation: question.explanation ?? "",
      };
    }),
  };
}

export async function getStudentQuizHistorySessions(userId: string) {
  const sessions = await prisma.toolSession.findMany({
    where: {
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.QUIZ_GENERATOR,
      },
    },
    include: quizSessionInclude,
    orderBy: { createdAt: "desc" },
  });

  return sessions
    .map((session) => mapSession(session))
    .filter((session): session is StudentQuizHistorySession => session !== null);
}

export async function getStudentQuizHistorySession({
  sessionId,
  userId,
}: {
  sessionId: string;
  userId: string;
}) {
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(sessionId)) {
    return null;
  }

  const session = await prisma.toolSession.findFirst({
    where: {
      id: sessionId,
      userId,
      deletedAt: null,
      tool: {
        key: ToolKey.QUIZ_GENERATOR,
      },
    },
    include: quizSessionInclude,
  });

  return session ? mapSession(session) : null;
}
