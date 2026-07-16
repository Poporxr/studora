import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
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
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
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

    // "Read" on my own outgoing messages means every other active member's
    // lastReadAt is at or past that message's createdAt.
    const otherMembers = members.filter((m) => m.userId !== user.id && !m.leftAt);
    const messages = page.page.map((message) => ({
      id: message._id,
      body: message.body,
      senderUserId: message.senderUserId,
      status: message.status,
      isMath: Boolean((message.metadata as { isMath?: boolean } | undefined)?.isMath),
      createdAt: message.createdAt,
      read:
        message.senderUserId === user.id
          ? otherMembers.length > 0 && otherMembers.every((m) => (m.lastReadAt ?? 0) >= message.createdAt)
          : undefined,
    }));

    return NextResponse.json({
      messages,
      nextCursor: page.continueCursor,
      isDone: page.isDone,
    }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error: any) {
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
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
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
    const isMath = Boolean(payload.isMath);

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
      body,
      isMath: isMath || undefined,
    });

    return NextResponse.json({ success: true, messageId: result.messageId, createdAt: result.createdAt });
  } catch (error: any) {
    console.error("[mobile-conversation-messages-post]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
