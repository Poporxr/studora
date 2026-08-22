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

// Owner/admin only (enforced in the Convex mutation) — edit a community's name/description.
export async function PATCH(
  request: Request,
  props: { params: Promise<{ conversationId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-community-update:${clerkId}`,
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

    const payload = await request.json().catch(() => null);
    const title = typeof payload?.title === "string" ? payload.title : undefined;
    const description = typeof payload?.description === "string" ? payload.description : undefined;

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    await convex.mutation(api.conversations.updateGroupInfo, {
      conversationId: params.conversationId as Id<"conversations">,
      actorUserId: user.id,
      title,
      description,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-community-update]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}

// Owner-only (enforced in the Convex mutation) — disbands the community.
export async function DELETE(
  request: Request,
  props: { params: Promise<{ conversationId: string }> }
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

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    await convex.mutation(api.conversations.deleteGroup, {
      conversationId: params.conversationId as Id<"conversations">,
      actorUserId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-community-delete]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}
