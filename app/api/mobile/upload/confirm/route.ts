import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-upload-confirm:${clerkId}`,
      limit: 10,
      message: "Too many confirm requests. Try again shortly.",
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

    const body = await request.json();
    const { documentId } = body;

    if (!documentId) {
      return NextResponse.json({ error: "documentId is required" }, { status: 400 });
    }

    const document = await prisma.uploadedDocument.findUnique({
      where: { id: documentId }
    });

    if (!document || document.ownerId !== user.id) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Mark document as ready
    // Note: If you need OCR or background processing, change this to "OCR_REQUIRED" 
    // and trigger a BullMQ job or webhook here.
    await prisma.uploadedDocument.update({
      where: { id: documentId },
      data: { processingStatus: "READY", processedAt: new Date() }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[mobile-upload-confirm]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
