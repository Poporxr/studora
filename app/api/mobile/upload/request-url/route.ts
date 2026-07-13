import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuidv4 } from "uuid";
import { checkApiRateLimit } from "@/lib/api-rate-limit";

// Configure S3Client for Cloudflare R2
const s3Client = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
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

    // Generate unique key for R2
    const fileExtension = fileName.split('.').pop();
    const fileKey = `uploads/${uuidv4()}.${fileExtension}`;

    // Create DB Record as PENDING
    const document = await prisma.uploadedDocument.create({
      data: {
        ownerId: user.id,
        purpose,
        fileName,
        fileKey,
        mimeType,
        sizeBytes,
        processingStatus: "PENDING",
      }
    });

    // Generate Cloudflare R2 Pre-signed URL
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: fileKey,
      ContentType: mimeType,
    });

    const uploadUrl = await getSignedUrl(s3Client as any, command, { expiresIn: 900 }); // 15 mins expiry

    return NextResponse.json({ documentId: document.id, uploadUrl });
  } catch (error: any) {
    console.error("[mobile-upload-request-url]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
