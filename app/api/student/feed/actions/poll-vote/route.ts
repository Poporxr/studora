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
    key: `studora:ratelimit:student-poll-vote:${user.id}`,
    limit: 60,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many poll votes. Try again shortly." },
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
    select: { expiresAt: true, id: true, kind: true },
  });

  if (!resource || resource.kind !== PostKind.POLL) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  if (resource.expiresAt && resource.expiresAt.getTime() < Date.now()) {
    return NextResponse.json({ error: "This poll has closed." }, { status: 400 });
  }

  const option = await prisma.pollOption.findUnique({
    where: { id: optionId },
    select: { id: true, resourceId: true },
  });

  if (!option || option.resourceId !== resource.id) {
    return NextResponse.json(
      { error: "Option not found on this poll." },
      { status: 400 },
    );
  }

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.pollVote.findUnique({
        where: { resourceId_userId: { resourceId: resource.id, userId: user.id } },
      });

      if (existing?.optionId === optionId) return;

      if (existing) {
        await tx.pollOption.update({
          data: { voteCount: { decrement: 1 } },
          where: { id: existing.optionId },
        });
        await tx.pollVote.update({
          data: { optionId },
          where: { id: existing.id },
        });
      } else {
        await tx.pollVote.create({
          data: { optionId, resourceId: resource.id, userId: user.id },
        });
      }

      await tx.pollOption.update({
        data: { voteCount: { increment: 1 } },
        where: { id: optionId },
      });
    });
  } catch (error) {
    const duplicate =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
    if (!duplicate) throw error;
  }

  await invalidateCacheScopes(["student-home", "student-post"]);

  const options = await prisma.pollOption.findMany({
    where: { resourceId: resource.id },
    orderBy: { sortOrder: "asc" },
    select: { id: true, text: true, voteCount: true },
  });

  return NextResponse.json({ options, viewerPollVoteOptionId: optionId });
}
