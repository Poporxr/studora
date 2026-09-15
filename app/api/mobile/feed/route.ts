import { NextResponse } from "next/server";
import { getMobileHomeFeedPage, type MobileHomeFeedScope, type MobileHomeFeedTab } from "@/lib/mobile-home-feed";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { isFeedCursor } from "@/lib/feed-cursor";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;
    const limited = await checkApiRateLimit({ key: `mobile-feed:${clerkId}`, limit: 90, windowSeconds: 60, message: "Too many feed requests." });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const limit = Number(searchParams.get("limit") ?? "10");
    if (!Number.isInteger(limit) || limit < 1 || limit > 20 || (cursor && !isFeedCursor(cursor))) {
      return NextResponse.json({ error: "Invalid feed pagination." }, { status: 400 });
    }
    const tabParam = searchParams.get("tab") || "for-you";
    const scopeParam = searchParams.get("scope") || "fresh";
    
    let tab: MobileHomeFeedTab = "for-you";
    if (tabParam === "following" || tabParam === "university") {
      tab = tabParam as MobileHomeFeedTab;
    }

    const scope: MobileHomeFeedScope = scopeParam === "older" ? "older" : "fresh";

    const page = await getMobileHomeFeedPage({
      userId: user.id,
      studentUniversityId: user.studentProfile?.universityId,
      cursor,
      limit,
      scope,
      tab,
    });

    return NextResponse.json(page, {
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-feed]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
