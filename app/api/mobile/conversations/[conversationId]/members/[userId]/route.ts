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

// Owner-only (enforced in the Convex mutation) — promote/demote a member.
export async function PATCH(
  request: Request,
  props: { params: Promise<{ conversationId: string; userId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const payload = await request.json().catch(() => null);
    const role = payload?.role;
    if (role !== "member" && role !== "admin") {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    await convex.mutation(api.conversations.updateMemberRole, {
      conversationId: params.conversationId as Id<"conversations">,
      actorUserId: user.id,
      targetUserId: params.userId,
      role,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-community-update-role]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}

// Owner/admin removing someone else, or a member removing themselves (leave).
export async function DELETE(
  request: Request,
  props: { params: Promise<{ conversationId: string; userId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-community-remove-member:${clerkId}`,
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

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    await convex.mutation(api.conversations.removeMember, {
      conversationId: params.conversationId as Id<"conversations">,
      actorUserId: user.id,
      targetUserId: params.userId,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-community-remove-member]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}
