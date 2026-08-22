import { NextResponse } from "next/server";
import { PostKind, Prisma } from "@/app/generated/prisma/client";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

/**
 * Unlike poll-vote, a quiz answer is final once submitted — allowing changes
 * would let someone keep guessing until they hit the correct option, which
 * defeats the point of a quiz. Re-submitting returns the original answer
 * instead of an error, since retrying on a flaky connection shouldn't look
 * like a rejection.
 */
export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const resourceId = typeof body.resourceId === "string" ? body.resourceId : null;
    const optionId = typeof body.optionId === "string" ? body.optionId : null;

    if (!resourceId || !optionId) {
      return NextResponse.json({ error: "resourceId and optionId are required." }, { status: 400 });
    }

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { id: true, kind: true },
    });

    if (!resource || resource.kind !== PostKind.QUIZ) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const existingAnswer = await prisma.quizPostAnswer.findUnique({
      where: { resourceId_userId: { resourceId, userId: user.id } },
    });

    if (existingAnswer) {
      const correctOption = await prisma.quizPostOption.findFirst({
        where: { resourceId, isCorrect: true },
        select: { id: true },
      });
      return NextResponse.json({
        isCorrect: existingAnswer.isCorrect,
        optionId: existingAnswer.optionId,
        correctOptionId: correctOption?.id ?? null,
      });
    }

    const option = await prisma.quizPostOption.findUnique({
      where: { id: optionId },
      select: { id: true, resourceId: true, isCorrect: true },
    });

    if (!option || option.resourceId !== resourceId) {
      return NextResponse.json({ error: "Option not found on this quiz." }, { status: 400 });
    }

    const correctOption = await prisma.quizPostOption.findFirst({
      where: { resourceId, isCorrect: true },
      select: { id: true },
    });

    try {
      await prisma.$transaction([
        prisma.quizPostAnswer.create({
          data: { resourceId, optionId, userId: user.id, isCorrect: option.isCorrect },
        }),
        prisma.quizPostOption.update({ where: { id: optionId }, data: { answerCount: { increment: 1 } } }),
      ]);
    } catch (transactionError) {
      // Two rapid taps can both pass the existingAnswer check above before either
      // commits — the loser's create() then hits the resourceId+userId unique
      // constraint (P2002). Not a real failure: re-read whichever answer actually
      // landed instead of surfacing a 500 for a race against yourself.
      const isDuplicateAnswer =
        transactionError instanceof Prisma.PrismaClientKnownRequestError && transactionError.code === "P2002";
      if (!isDuplicateAnswer) throw transactionError;

      const landedAnswer = await prisma.quizPostAnswer.findUnique({
        where: { resourceId_userId: { resourceId, userId: user.id } },
      });
      return NextResponse.json({
        isCorrect: landedAnswer?.isCorrect ?? option.isCorrect,
        optionId: landedAnswer?.optionId ?? optionId,
        correctOptionId: correctOption?.id ?? null,
      });
    }

    return NextResponse.json({ isCorrect: option.isCorrect, optionId, correctOptionId: correctOption?.id ?? null });
  } catch (error: unknown) {
    console.error("[mobile-quiz-answer]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
