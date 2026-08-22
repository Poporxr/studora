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

// A tap on the same emoji again clears it; a different emoji replaces it —
// enforced server-side in convex/chatMessageReactions.ts's toggle mutation.
export async function POST(
  request: Request,
  props: { params: Promise<{ conversationId: string; messageId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-message-react:${clerkId}`,
      limit: 60,
      message: "Too many reactions. Slow down a little.",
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

    const payload = await request.json().catch(() => null);
    const emoji = typeof payload?.emoji === "string" ? payload.emoji.trim() : "";
    if (!emoji || emoji.length > 8) {
      return NextResponse.json({ error: "A valid emoji is required." }, { status: 400 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const result = await convex.mutation(api.chatMessageReactions.toggle, {
      messageId: params.messageId as Id<"chatMessages">,
      conversationId: params.conversationId as Id<"conversations">,
      userId: user.id,
      clerkUserId: clerkId!,
      emoji,
    });

    return NextResponse.json({ success: true, emoji: result.emoji });
  } catch (error: unknown) {
    console.error("[mobile-message-react]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
