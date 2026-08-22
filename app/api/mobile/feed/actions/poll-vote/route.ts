import { NextResponse } from "next/server";
import { PostKind, Prisma } from "@/app/generated/prisma/client";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

/** Casting a vote allows changing your mind — re-voting moves your vote to the new option rather than rejecting the request. */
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
      select: { id: true, kind: true, expiresAt: true },
    });

    if (!resource || resource.kind !== PostKind.POLL) {
      return NextResponse.json({ error: "Poll not found." }, { status: 404 });
    }

    if (resource.expiresAt && resource.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "This poll has closed." }, { status: 400 });
    }

    const option = await prisma.pollOption.findUnique({ where: { id: optionId }, select: { id: true, resourceId: true } });
    if (!option || option.resourceId !== resourceId) {
      return NextResponse.json({ error: "Option not found on this poll." }, { status: 400 });
    }

    try {
      await prisma.$transaction(async (tx) => {
        const existing = await tx.pollVote.findUnique({
          where: { resourceId_userId: { resourceId, userId: user.id } },
        });

        if (existing && existing.optionId === optionId) return;

        if (existing) {
          await tx.pollOption.update({ where: { id: existing.optionId }, data: { voteCount: { decrement: 1 } } });
          await tx.pollVote.update({ where: { id: existing.id }, data: { optionId } });
        } else {
          await tx.pollVote.create({ data: { resourceId, optionId, userId: user.id } });
        }

        await tx.pollOption.update({ where: { id: optionId }, data: { voteCount: { increment: 1 } } });
      });
    } catch (transactionError) {
      // Two rapid taps can both read "no existing vote" before either commits — the
      // resourceId+userId unique constraint then rejects the loser's create() with
      // P2002. That's not a real failure, just a lost race against yourself; the
      // response below reflects whichever vote actually landed.
      const isDuplicateVote =
        transactionError instanceof Prisma.PrismaClientKnownRequestError && transactionError.code === "P2002";
      if (!isDuplicateVote) throw transactionError;
    }

    const options = await prisma.pollOption.findMany({
      where: { resourceId },
      orderBy: { sortOrder: "asc" },
      select: { id: true, text: true, voteCount: true },
    });

    return NextResponse.json({ options, viewerPollVoteOptionId: optionId });
  } catch (error: unknown) {
    console.error("[mobile-poll-vote]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
