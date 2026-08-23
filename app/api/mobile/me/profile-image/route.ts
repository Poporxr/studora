import { NextResponse } from "next/server";
import { UploadedDocumentPurpose } from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import { moderateProfileImageCandidate } from "@/lib/moderation/reviews";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-profile-image:${clerkId}`,
      limit: 5,
      message: "Too many profile photo updates. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = (await request.json().catch(() => null)) as { documentId?: unknown } | null;
    const documentId = typeof body?.documentId === "string" ? body.documentId.trim() : "";

    if (!documentId) {
      return NextResponse.json({ error: "documentId is required." }, { status: 400 });
    }

    const document = await prisma.uploadedDocument.findFirst({
      where: {
        deletedAt: null,
        id: documentId,
        ownerId: user.id,
        purpose: UploadedDocumentPurpose.PROFILE_IMAGE,
      },
      select: { id: true },
    });

    if (!document) {
      return NextResponse.json({ error: "Profile photo upload not found." }, { status: 404 });
    }

    const result = await moderateProfileImageCandidate({ documentId: document.id, userId: user.id });

    return NextResponse.json({
      approved: result.approved,
      imageUrl: result.approved ? result.url ?? null : null,
      success: true,
    });
  } catch (error) {
    console.error("[mobile-profile-image-moderation]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
