import { NextResponse } from "next/server";
import { getMobileHomeFeedPage, type MobileHomeFeedScope, type MobileHomeFeedTab } from "@/lib/mobile-home-feed";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const limit = parseInt(searchParams.get("limit") || "10", 10);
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
