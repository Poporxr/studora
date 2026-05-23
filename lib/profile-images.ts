import { UploadedDocumentPurpose } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

export function profileImageProxyUrl(userId: string, imageId: string) {
  const params = new URLSearchParams({ imageId, userId });

  return `/api/student/profile-image?${params.toString()}`;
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
      purpose: UploadedDocumentPurpose.PROFILE_IMAGE,
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      ownerId: true,
    },
  });

  for (const image of images) {
    if (!image.ownerId || imageUrls.has(image.ownerId)) continue;

    imageUrls.set(image.ownerId, profileImageProxyUrl(image.ownerId, image.id));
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
  return userId ? (latestImageUrls.get(userId) ?? fallbackUrl ?? null) : null;
}
