import { UploadedDocumentProcessingStatus, UploadedDocumentPurpose } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getR2PublicUrl } from "@/lib/r2-presigned-upload";

function isProfileImageProxyUrl(value: string) {
  return value.startsWith("/api/student/profile-image");
}

function getPublicProfileImageUrl({
  fileKey,
  url,
}: {
  fileKey: string;
  url: string | null;
}) {
  if (url && !isProfileImageProxyUrl(url)) {
    return url;
  }

  return getR2PublicUrl(fileKey);
}

function getPublicFallbackUrl(value: string | null | undefined) {
  if (!value || isProfileImageProxyUrl(value)) {
    return null;
  }

  return value;
}

export async function getLatestProfileImageUrls(userIds: string[]) {
  const uniqueUserIds = [...new Set(userIds.filter(Boolean))];
  const imageUrls = new Map<string, string>();

  if (uniqueUserIds.length === 0) {
    return imageUrls;
  }

  const images = await prisma.uploadedDocument.findMany({
    where: {
      deletedAt: null,
      ownerId: { in: uniqueUserIds },
      processingStatus: UploadedDocumentProcessingStatus.READY,
      purpose: UploadedDocumentPurpose.PROFILE_IMAGE,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      fileKey: true,
      ownerId: true,
      url: true,
    },
  });

  for (const image of images) {
    if (!image.ownerId || imageUrls.has(image.ownerId)) continue;

    const imageUrl = getPublicProfileImageUrl(image);

    if (imageUrl) {
      imageUrls.set(image.ownerId, imageUrl);
    }
  }

  return imageUrls;
}

export function getResolvedProfileImageUrl({
  fallbackUrl,
  latestImageUrls,
  userId,
}: {
  fallbackUrl?: string | null;
  latestImageUrls: Map<string, string>;
  userId?: string | null;
}) {
  return userId
    ? (latestImageUrls.get(userId) ?? getPublicFallbackUrl(fallbackUrl))
    : null;
}
