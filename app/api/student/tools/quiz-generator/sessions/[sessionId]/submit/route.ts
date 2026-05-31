import { NextResponse } from "next/server";
import { z } from "zod";

import { ToolSessionStatus, UserRole } from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

const submitSchema = z.object({
  answers: z.record(z.string().uuid(), z.number().int().min(0).max(5)),
});

async function handlePost(
  request: Request,
  context: RouteContext<"/api/student/tools/quiz-generator/sessions/[sessionId]/submit">,
) {
  const user = await getCurrentDbUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Students only." }, { status: 403 });
  }

  const { sessionId } = await context.params;
  const payload = submitSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    return NextResponse.json(
      { error: "Invalid quiz submission." },
      { status: 400 },
    );
  }

  const toolSession = await prisma.toolSession.findFirst({
    where: {
      id: sessionId,
      userId: user.id,
      deletedAt: null,
    },
    include: {
      quiz: {
        include: {
          questions: {
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  if (!toolSession?.quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  const answers = payload.data.answers;
  let score = 0;
  const updates = toolSession.quiz.questions.map((question) => {
    const options = Array.isArray(question.options)
      ? question.options.filter(
          (option): option is string => typeof option === "string",
        )
      : [];
    const selectedIndex = answers[question.id];
    const userAnswer =
      selectedIndex === undefined ? null : (options[selectedIndex] ?? null);
    const isCorrect =
      userAnswer !== null && userAnswer.trim() === question.correctAnswer?.trim();

    if (isCorrect) {
      score += 1;
    }

    return prisma.quizQuestion.update({
      where: { id: question.id },
      data: {
        userAnswer,
        isCorrect,
      },
    });
  });

  await prisma.$transaction([
    ...updates,
    prisma.quizSession.update({
      where: { id: toolSession.quiz.id },
      data: {
        score,
        maxScore: toolSession.quiz.questions.length,
        completedAt: new Date(),
      },
    }),
    prisma.toolSession.update({
      where: { id: toolSession.id },
      data: {
        status: ToolSessionStatus.COMPLETED,
        completedAt: new Date(),
      },
    }),
  ]);

  return NextResponse.json(
    {
      score,
      maxScore: toolSession.quiz.questions.length,
      percentage:
        toolSession.quiz.questions.length === 0
          ? 0
          : Math.round((score / toolSession.quiz.questions.length) * 100),
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/student/tools/quiz-generator/sessions/[sessionId]/submit">,
) {
  try {
    return await handlePost(request, context);
  } catch (error) {
    console.error("Quiz submission failed", error);

    return NextResponse.json(
      { error: "Quiz submission is temporarily unavailable. Try again." },
      { status: 500 },
    );
  }
}
