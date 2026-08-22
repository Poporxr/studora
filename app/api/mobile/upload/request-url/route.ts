import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { createPresignedR2PutUrl, getR2BucketName, getR2PublicUrl } from "@/lib/r2-presigned-upload";

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-upload-request:${clerkId}`,
      limit: 5,
      message: "Too many upload requests. Try again shortly.",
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
    const { fileName, mimeType, sizeBytes, purpose } = body;

    if (!fileName || !mimeType || !sizeBytes || !purpose) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Prevent massive uploads (e.g. max 50MB)
    if (sizeBytes > 50 * 1024 * 1024) {
      return NextResponse.json({ error: "File exceeds 50MB limit" }, { status: 413 });
    }

    const bucketName = getR2BucketName();
    if (!bucketName) {
      return NextResponse.json({ error: "R2_BUCKET_NAME or S3_BUCKET_NAME is not configured." }, { status: 500 });
    }

    // Generate unique key for R2
    const fileExtension = fileName.split('.').pop();
    const fileKey = `uploads/${randomUUID()}.${fileExtension}`;

    // The public URL is deterministic from the file key alone — no need to
    // wait for background processing to set it. The web upload path
    // (student-resource-submissions) sets this at creation time too; the
    // mobile path never did, which left every mobile-uploaded file's
    // ResourceFile.url permanently empty at confirm time (see confirm/route.ts).
    const fileUrl = getR2PublicUrl(fileKey);

    // Create DB Record as PENDING
    const document = await prisma.uploadedDocument.create({
      data: {
        ownerId: user.id,
        purpose,
        fileName,
        fileKey,
        mimeType,
        sizeBytes,
        url: fileUrl,
        processingStatus: "PENDING",
      }
    });

    // Generate Cloudflare R2 Pre-signed URL
    const uploadUrl = createPresignedR2PutUrl({
      bucketName,
      contentType: mimeType,
      fileKey,
      expiresInSeconds: 900, // 15 mins expiry
    });

    return NextResponse.json({ documentId: document.id, uploadUrl });
  } catch (error: unknown) {
    console.error("[mobile-upload-request-url]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
