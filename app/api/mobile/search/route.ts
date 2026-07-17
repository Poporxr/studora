import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { getMobileSearchData } from "@/lib/mobile-search";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-search:${clerkId}`,
      limit: 45,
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

    const data = await getMobileSearchData({
      viewerId: user.id,
      departmentId: user.studentProfile?.departmentId,
      levelId: user.studentProfile?.levelId,
      query,
    });

    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, max-age=20" },
    });
  } catch (error: any) {
    console.error("[mobile-search]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
