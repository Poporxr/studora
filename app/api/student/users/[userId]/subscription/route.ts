import { notifyNewFollower } from "@/lib/student-follow-notifications";
import { NextResponse } from "next/server";

import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { rateLimit } from "@/lib/redis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:student-subscription:${user.id}`,
    limit: 60,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many subscription changes. Try again shortly." },
      { headers: { "Retry-After": String(limit.resetSeconds) }, status: 429 },
    );
  }

  const { userId } = await params;
  if (!userId || userId === user.id) {
    return NextResponse.json({ error: "You cannot follow yourself." }, { status: 400 });
  }

  const target = await prisma.user.findFirst({
    where: { deletedAt: null, id: userId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!target) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const existing = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId: user.id, followingId: target.id } },
    select: { id: true },
  });

  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } });
  } else {
    await prisma.follow.create({ data: { followerId: user.id, followingId: target.id } });
    await notifyNewFollower(user.id, target.id);
  }

  const subscriberCount = await prisma.follow.count({ where: { followingId: target.id } });
  return NextResponse.json({ subscribed: !existing, subscriberCount });
}
