import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

/** Read-only academic snapshot for Settings > University — sourced live from StudentProfile, not the Clerk metadata cache, so it can never drift from the DB. */
export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: {
        studentProfile: {
          select: {
            university: { select: { name: true, shortName: true } },
            department: { select: { name: true } },
            level: { select: { name: true } },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      institution: user.studentProfile?.university?.name ?? null,
      institutionShortName: user.studentProfile?.university?.shortName ?? null,
      department: user.studentProfile?.department?.name ?? null,
      level: user.studentProfile?.level?.name ?? null,
    });
  } catch (error) {
    console.error("[mobile-me-academic-get]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
