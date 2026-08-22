import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-uploads:${clerkId}`,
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

    const uploads = await prisma.resourceSubmission.findMany({
      where: {
        submitterId: user.id,
        deletedAt: null
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        type: true,
        createdAt: true,
        reviewerNote: true,
        course: {
          select: { code: true }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Group uploads by status for the frontend tabs
    const pending = uploads.filter(u => ['SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED'].includes(u.status));
    const accepted = uploads.filter(u => u.status === 'APPROVED');
    const rejected = uploads.filter(u => u.status === 'REJECTED');

    return NextResponse.json({ pending, accepted, rejected });
  } catch (error: unknown) {
    console.error("[mobile-uploads]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
