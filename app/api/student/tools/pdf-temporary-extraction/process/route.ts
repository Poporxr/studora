import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  UploadedDocumentProcessingStatus,
  UserRole,
  UserStatus,
} from "@/app/generated/prisma/client";
import { getCurrentDbUser } from "@/lib/auth/current-user";
import { processUploadedDocumentWithPdfService } from "@/lib/pdf-processing-service";
import { getR2PublicUrl } from "@/lib/r2-presigned-upload";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

const requestSchema = z.object({
  uploadedDocumentId: z.string().uuid(),
  source: z.string().trim().optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentDbUser();

  if (!user || user.role !== UserRole.STUDENT) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
    return NextResponse.json({ error: "Account is not active." }, { status: 403 });
  }

  const payload = requestSchema.safeParse(await request.json().catch(() => null));

  if (!payload.success) {
    return NextResponse.json(
      { error: "A valid uploadedDocumentId is required." },
      { status: 400 },
    );
  }

  const { uploadedDocumentId, source = "student-tool-upload" } = payload.data;

  const document = await prisma.uploadedDocument.findFirst({
    where: {
      id: uploadedDocumentId,
      ownerId: user.id,
      deletedAt: null,
    },
    select: {
      id: true,
      fileKey: true,
      processingStatus: true,
    },
  });

  if (!document) {
    return NextResponse.json(
      { error: "Uploaded document not found." },
      { status: 404 },
    );
  }

  // Update public url and set status to PENDING
  const fileUrl = getR2PublicUrl(document.fileKey);
  await prisma.uploadedDocument.update({
    where: { id: document.id },
    data: {
      url: fileUrl,
      processingStatus: UploadedDocumentProcessingStatus.PENDING,
      processedAt: null,
      processingError: null,
    },
  });

  // Trigger processing asynchronously
  void processUploadedDocumentWithPdfService({
    source,
    uploadedDocumentId: document.id,
  })
    .then((res) => {
      console.info(
        `[Async PDF Processing Complete] id: ${document.id}, status: ${res.status}`,
      );
    })
    .catch((err) => {
      console.error(`[Async PDF Processing Error] id: ${document.id}`, err);
    });

  return NextResponse.json(
    {
      success: true,
      uploadedDocumentId: document.id,
      status: "PENDING",
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
