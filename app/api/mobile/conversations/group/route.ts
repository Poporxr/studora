import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

// Creates a community (internal Convex conversation type "group") — any
// signed-in student can create one and becomes its owner.
export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-create-community:${clerkId}`,
      limit: 10,
      message: "Too many communities created. Try again shortly.",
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
    const title = typeof payload?.title === "string" ? payload.title.trim() : "";
    const description = typeof payload?.description === "string" ? payload.description.trim() : undefined;
    const memberUserIds = Array.isArray(payload?.memberUserIds)
      ? payload.memberUserIds.filter((id: unknown): id is string => typeof id === "string")
      : [];

    if (!title) {
      return NextResponse.json({ error: "A community needs a name." }, { status: 400 });
    }
    if (title.length > 80) {
      return NextResponse.json({ error: "Community name is too long." }, { status: 400 });
    }

    const convex = getConvexClient();
    if (!convex) {
      return NextResponse.json({ error: "Chat service is not configured." }, { status: 503 });
    }

    const result = await convex.mutation(api.conversations.createGroup, {
      creatorUserId: user.id,
      clerkUserId: clerkId!,
      title,
      description,
      memberUserIds,
    });

    return NextResponse.json({ success: true, conversationId: result.conversationId });
  } catch (error: unknown) {
    console.error("[mobile-create-community]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}
