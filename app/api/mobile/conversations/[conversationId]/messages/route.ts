import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

async function resolveUser(clerkId: string) {
  return prisma.user.findFirst({
    where: { clerkId },
    select: { id: true }
  });
}

export async function GET(
  request: Request,
  props: { params: Promise<{ conversationId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await resolveUser(clerkId!);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const conversationId = params.conversationId as Id<"conversations">;
    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const numItems = parseInt(searchParams.get("limit") || "30", 10);

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const members = await convex.query(api.conversations.getMembers, { conversationId });
    const myMembership = members.find((m) => m.userId === user.id);
    if (!myMembership) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const page = await convex.query(api.chatMessages.listByConversationPaginated, {
      conversationId,
      paginationOpts: { numItems, cursor: cursor || null },
    });

    const messageIds = page.page.map((message) => message._id);
    const replyToIds = page.page
      .map((message) => message.replyToMessageId)
      .filter((id): id is NonNullable<typeof id> => Boolean(id));

    const [reactionSummaries, replyPreviews] = await Promise.all([
      messageIds.length > 0
        ? convex.query(api.chatMessageReactions.getSummaryMany, { messageIds, userId: user.id })
        : Promise.resolve({} as Record<string, { emoji: string; count: number; mine?: string }>),
      replyToIds.length > 0
        ? convex.query(api.chatMessages.getManyByIds, { messageIds: replyToIds })
        : Promise.resolve({} as Record<string, { body: string; senderUserId: string } | null>),
    ]);

    // conversationMembers rows carry no display name (Convex doesn't know
    // about Postgres User records) — resolve names the same way the
    // conversations list endpoint does.
    const replySenderIds = [...new Set(Object.values(replyPreviews).map((p) => p?.senderUserId).filter((id): id is string => Boolean(id)))];
    const replySenders = replySenderIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: replySenderIds } },
          select: { id: true, firstName: true, lastName: true, username: true },
        })
      : [];
    const replySenderNames = new Map(
      replySenders.map((u) => [u.id, [u.firstName, u.lastName].filter(Boolean).join(" ").trim() || u.username || "Studora user"])
    );

    // "Read" on my own outgoing messages means every other active member's
    // lastReadAt is at or past that message's createdAt.
    const otherMembers = members.filter((m) => m.userId !== user.id && !m.leftAt);
    const messages = page.page.map((message) => {
      const replyPreviewRaw = message.replyToMessageId ? replyPreviews[message.replyToMessageId] : null;
      return {
        id: message._id,
        clientMessageId: message.clientMessageId,
        body: message.body,
        senderUserId: message.senderUserId,
        status: message.status,
        isMath: Boolean((message.metadata as { isMath?: boolean } | undefined)?.isMath),
        createdAt: message.createdAt,
        read:
          message.senderUserId === user.id
            ? otherMembers.length > 0 && otherMembers.every((m) => (m.lastReadAt ?? 0) >= message.createdAt)
            : undefined,
        replyToMessageId: message.replyToMessageId ?? undefined,
        replyPreview: replyPreviewRaw
          ? {
              body: replyPreviewRaw.body,
              senderUserId: replyPreviewRaw.senderUserId,
              senderName: replyPreviewRaw.senderUserId === user.id ? "You" : replySenderNames.get(replyPreviewRaw.senderUserId) ?? "Studora user",
            }
          : undefined,
        reaction: reactionSummaries[message._id],
      };
    });

    return NextResponse.json({
      messages,
      nextCursor: page.continueCursor,
      isDone: page.isDone,
    }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error: unknown) {
    console.error("[mobile-conversation-messages-get]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  props: { params: Promise<{ conversationId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-conversation-send:${clerkId}`,
      limit: 60,
      message: "You're sending messages too fast. Slow down a little.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await resolveUser(clerkId!);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const conversationId = params.conversationId as Id<"conversations">;
    const payload = await request.json();
    const body = typeof payload.body === "string" ? payload.body.trim() : "";
    const clientMessageId =
      typeof payload.clientMessageId === "string" && payload.clientMessageId.length <= 128
        ? payload.clientMessageId
        : undefined;
    const isMath = Boolean(payload.isMath);
    const replyToMessageId = typeof payload.replyToMessageId === "string" ? payload.replyToMessageId : undefined;

    if (!body) {
      return NextResponse.json({ error: "Message body is required." }, { status: 400 });
    }
    if (body.length > 4000) {
      return NextResponse.json({ error: "Message is too long." }, { status: 400 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const result = await convex.mutation(api.chatMessages.send, {
      conversationId,
      senderUserId: user.id,
      clerkUserId: clerkId!,
      clientMessageId,
      body,
      isMath: isMath || undefined,
      replyToMessageId: replyToMessageId as Id<"chatMessages"> | undefined,
    });

    return NextResponse.json({ success: true, messageId: result.messageId, createdAt: result.createdAt, clientMessageId });
  } catch (error: unknown) {
    console.error("[mobile-conversation-messages-post]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
