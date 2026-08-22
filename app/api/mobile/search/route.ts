import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { getMobileSearchCategoryPage, getMobileSearchData, type MobileSearchCategory } from "@/lib/mobile-search";

const CATEGORIES: MobileSearchCategory[] = ["people", "resources", "courses"];

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-search:${clerkId}`,
      limit: 60,
      message: "Too many search requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { departmentId: true, levelId: true } } },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") ?? "";
    const categoryParam = searchParams.get("category");

    // No `category` -> the blended top-level snapshot the base search screen
    // and the overlay's "Top" tab use. A valid `category` switches to a
    // paginated single-category page for that tab's infinite scroll.
    if (categoryParam && CATEGORIES.includes(categoryParam as MobileSearchCategory)) {
      const offset = Math.max(parseInt(searchParams.get("offset") || "0", 10) || 0, 0);
      const limit = parseInt(searchParams.get("limit") || "20", 10) || 20;

      const page = await getMobileSearchCategoryPage({
        viewerId: user.id,
        departmentId: user.studentProfile?.departmentId,
        levelId: user.studentProfile?.levelId,
        query,
        category: categoryParam as MobileSearchCategory,
        offset,
        limit,
      });

      return NextResponse.json(page, {
        headers: { "Cache-Control": "private, max-age=20" },
      });
    }

    const data = await getMobileSearchData({
      viewerId: user.id,
      departmentId: user.studentProfile?.departmentId,
      levelId: user.studentProfile?.levelId,
      query,
    });

    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, max-age=20" },
    });
  } catch (error: unknown) {
    console.error("[mobile-search]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
