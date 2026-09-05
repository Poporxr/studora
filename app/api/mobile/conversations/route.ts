import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const rows = await convex.query(api.conversations.listForUser, { userId: user.id });

    const otherUserIds = Array.from(
      new Set(rows.flatMap((row) => row.otherMembers.map((m) => m.userId)))
    );

    const [otherUsers, profileImageUrls, verifiedUserIds, subscriptionBadgeUserIds] = await Promise.all([
      otherUserIds.length > 0
        ? prisma.user.findMany({
            where: { id: { in: otherUserIds } },
            select: { id: true, firstName: true, lastName: true, username: true, imageUrl: true }
          })
        : Promise.resolve([]),
      getLatestProfileImageUrls(otherUserIds),
      getApprovedVerificationUserIds(otherUserIds),
      getProSubscriptionBadgeUserIds(otherUserIds),
    ]);
    const otherUsersById = new Map(otherUsers.map((u) => [u.id, u]));

    const conversations = rows.map((row) => ({
      id: row.conversation._id,
      type: row.conversation.type,
      title: row.conversation.title ?? null,
      description: row.conversation.description ?? null,
      lastMessageAt: row.conversation.lastMessageAt ?? row.conversation.createdAt,
      muted: Boolean(row.membership.mutedUntil && row.membership.mutedUntil > Date.now()),
      unreadCount: row.unreadCount,
      // The viewer's own role — drives whether admin controls (add/remove
      // members, edit info, promote/demote, disband) render at all.
      myRole: row.membership.role,
      lastMessage: row.lastMessage
        ? {
            body: row.lastMessage.body,
            senderUserId: row.lastMessage.senderUserId,
            createdAt: row.lastMessage.createdAt,
          }
        : null,
      members: row.otherMembers
        .map((m) => {
          const u = otherUsersById.get(m.userId);
          if (!u) return null;
          const name = [u.firstName, u.lastName].filter(Boolean).join(" ").trim() || u.username || "Studora user";
          return {
            id: u.id,
            name,
            username: u.username,
            imageUrl: getResolvedProfileImageUrl({ fallbackUrl: u.imageUrl, latestImageUrls: profileImageUrls, userId: u.id }),
            isVerified: verifiedUserIds.has(u.id),
            subscriptionBadge: subscriptionBadgeUserIds.has(u.id),
            role: m.role,
          };
        })
        .filter((m): m is NonNullable<typeof m> => m !== null),
    }));

    return NextResponse.json({ conversations }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error: unknown) {
    console.error("[mobile-conversations-list]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-conversation-create:${clerkId}`,
      limit: 20,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const payload = await request.json();
    const otherUserId = payload.otherUserId as string;

    if (!otherUserId) {
      return NextResponse.json({ error: "otherUserId is required." }, { status: 400 });
    }

    const otherUser = await prisma.user.findUnique({
      where: { id: otherUserId },
      select: { id: true }
    });

    if (!otherUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const result = await convex.mutation(api.conversations.getOrCreateDirect, {
      userId: user.id,
      clerkUserId: clerkId!,
      otherUserId,
    });

    return NextResponse.json({ conversationId: result.conversationId, created: result.created });
  } catch (error: unknown) {
    console.error("[mobile-conversations-create]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
