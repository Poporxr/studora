import { notifyNewFollower } from "@/lib/student-follow-notifications";
import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { invalidateCacheScopes } from "@/lib/redis";

/**
 * Toggles a Follow row — the same model the profile endpoint's
 * `_count.followers`/`_count.following` already reads from. UI-facing copy
 * calls this "Subscribe"; the Follow model/relation names are unchanged.
 */
export async function POST(
  request: Request,
  props: { params: Promise<{ userId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-follow:${clerkId}`,
      limit: 60,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const me = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true },
    });
    if (!me) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const targetId = params.userId;
    if (targetId === me.id) {
      return NextResponse.json({ error: "You can't follow yourself." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: me.id, followingId: targetId } },
      select: { id: true },
    });

    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      await Promise.all([invalidateCacheScopes(["mobile-search"], me.id), invalidateCacheScopes(["mobile-search"], targetId)]);
      const followerCount = await prisma.follow.count({ where: { followingId: targetId } });
      return NextResponse.json({ following: false, followerCount });
    }

    await prisma.follow.create({ data: { followerId: me.id, followingId: targetId } });
    await Promise.all([invalidateCacheScopes(["mobile-search"], me.id), invalidateCacheScopes(["mobile-search"], targetId)]);
    await notifyNewFollower(me.id, targetId);
    const followerCount = await prisma.follow.count({ where: { followingId: targetId } });
    return NextResponse.json({ following: true, followerCount });
  } catch (error: unknown) {
    console.error("[mobile-user-follow]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
