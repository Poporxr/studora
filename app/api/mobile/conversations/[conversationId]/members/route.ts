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

// Owner/admin only (enforced in the Convex mutation) — adds members to a community.
export async function POST(
  request: Request,
  props: { params: Promise<{ conversationId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-community-add-members:${clerkId}`,
      limit: 30,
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

    const payload = await request.json().catch(() => null);
    const memberUserIds = Array.isArray(payload?.memberUserIds)
      ? payload.memberUserIds.filter((id: unknown): id is string => typeof id === "string")
      : [];
    if (memberUserIds.length === 0) {
      return NextResponse.json({ error: "Select at least one person to add." }, { status: 400 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const result = await convex.mutation(api.conversations.addMembers, {
      conversationId: params.conversationId as Id<"conversations">,
      actorUserId: user.id,
      memberUserIds,
    });

    return NextResponse.json({ success: true, added: result.added });
  } catch (error: unknown) {
    console.error("[mobile-community-add-members]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}
