import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient, UploadedDocumentPurpose } from "../app/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
const configuredPublicBaseUrl =
  process.env.R2_PUBLIC_BASE_URL ?? process.env.S3_PUBLIC_BASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required.");
}

if (!configuredPublicBaseUrl) {
  throw new Error("R2_PUBLIC_BASE_URL or S3_PUBLIC_BASE_URL is required.");
}

const publicBaseUrl = configuredPublicBaseUrl;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

function publicUrlForKey(fileKey: string) {
  return `${publicBaseUrl.replace(/\/$/, "")}/${fileKey}`;
}

async function main() {
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      uploadedDocuments: {
        some: {
          deletedAt: null,
          purpose: UploadedDocumentPurpose.PROFILE_IMAGE,
        },
      },
    },
    select: {
      id: true,
      imageUrl: true,
      uploadedDocuments: {
        orderBy: { createdAt: "desc" },
        where: {
          deletedAt: null,
          purpose: UploadedDocumentPurpose.PROFILE_IMAGE,
        },
        select: {
          id: true,
          fileKey: true,
          url: true,
        },
      },
    },
  });

  let updatedDocuments = 0;
  let updatedUsers = 0;

  for (const user of users) {
    for (const image of user.uploadedDocuments) {
      const imageUrl = publicUrlForKey(image.fileKey);

      if (image.url === imageUrl) continue;

      await prisma.uploadedDocument.update({
        data: { url: imageUrl },
        where: { id: image.id },
      });
      updatedDocuments += 1;
    }

    const latestImage = user.uploadedDocuments[0];
    if (!latestImage) continue;

    const imageUrl = publicUrlForKey(latestImage.fileKey);
    if (user.imageUrl === imageUrl) continue;

    await prisma.user.update({
      data: { imageUrl },
      where: { id: user.id },
    });
    updatedUsers += 1;
  }

  console.info(
    `Updated ${updatedUsers} user profile image URL${updatedUsers === 1 ? "" : "s"} and ${updatedDocuments} uploaded document URL${updatedDocuments === 1 ? "" : "s"}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
