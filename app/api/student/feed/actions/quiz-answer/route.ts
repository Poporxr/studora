import { NextResponse } from "next/server";
import { PostKind, Prisma } from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:student-quiz-answer:${user.id}`,
    limit: 60,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many quiz answers. Try again shortly." },
      { headers: { "Retry-After": String(limit.resetSeconds) }, status: 429 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    optionId?: unknown;
    resourceId?: unknown;
  } | null;
  const resourceId = typeof body?.resourceId === "string" ? body.resourceId.trim() : "";
  const optionId = typeof body?.optionId === "string" ? body.optionId.trim() : "";

  if (!resourceId || !optionId) {
    return NextResponse.json(
      { error: "resourceId and optionId are required." },
      { status: 400 },
    );
  }

  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    select: { id: true, kind: true },
  });

  if (!resource || resource.kind !== PostKind.QUIZ) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  const existingAnswer = await prisma.quizPostAnswer.findUnique({
    where: { resourceId_userId: { resourceId: resource.id, userId: user.id } },
  });
  const correctOption = await prisma.quizPostOption.findFirst({
    where: { isCorrect: true, resourceId: resource.id },
    select: { id: true },
  });

  if (existingAnswer) {
    return NextResponse.json({
      correctOptionId: correctOption?.id ?? null,
      isCorrect: existingAnswer.isCorrect,
      optionId: existingAnswer.optionId,
    });
  }

  const option = await prisma.quizPostOption.findUnique({
    where: { id: optionId },
    select: { id: true, isCorrect: true, resourceId: true },
  });

  if (!option || option.resourceId !== resource.id) {
    return NextResponse.json(
      { error: "Option not found on this quiz." },
      { status: 400 },
    );
  }

  try {
    await prisma.$transaction([
      prisma.quizPostAnswer.create({
        data: {
          isCorrect: option.isCorrect,
          optionId,
          resourceId: resource.id,
          userId: user.id,
        },
      }),
      prisma.quizPostOption.update({
        data: { answerCount: { increment: 1 } },
        where: { id: optionId },
      }),
    ]);
  } catch (error) {
    const duplicate =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    if (!duplicate) throw error;
  }

  await invalidateCacheScopes(["student-home", "student-post"]);

  const landedAnswer = await prisma.quizPostAnswer.findUnique({
    where: { resourceId_userId: { resourceId: resource.id, userId: user.id } },
  });

  return NextResponse.json({
    correctOptionId: correctOption?.id ?? null,
    isCorrect: landedAnswer?.isCorrect ?? option.isCorrect,
    optionId: landedAnswer?.optionId ?? optionId,
  });
}
