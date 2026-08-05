import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import {
  PostKind,
  ResourceStatus,
  ResourceVisibility,
  UploadedDocumentProcessingStatus,
  UploadedDocumentPurpose,
} from "@/app/generated/prisma/client";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { createPostSchema } from "@/lib/resource-upload-validation";
import {
  getStudentHomeContext,
  getStudentHomeFeedItemForResource,
} from "@/lib/student-home-feed";

export const dynamic = "force-dynamic";

const UNTITLED_POST_TITLE = "Untitled post";

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);

  return slug || "post";
}

async function getUniqueSlug(seed: string) {
  const base = slugify(seed);
  const candidate = `${base}-${randomUUID().slice(0, 8)}`;

  const existing = await prisma.resource.findUnique({
    where: { slug: candidate },
    select: { id: true },
  });

  return existing ? `${base}-${randomUUID().slice(0, 12)}` : candidate;
}

export async function POST(request: Request) {
  try {
    const user = await requireStudentUser();
    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:student-create-post:${user.id}`,
      limit: 8,
      message: "You're posting too fast. Try again in a bit.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const universityId = user.studentProfile?.universityId;
    if (!universityId) {
      return NextResponse.json(
        { error: "Complete onboarding before posting." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const parsed = createPostSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid post." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    let resourceId: string;

    if (data.kind === "TEXT") {
      if (!data.text && !data.imageDocumentId) {
        return NextResponse.json(
          { error: "Write something before posting." },
          { status: 400 },
        );
      }

      let fileCreate:
        | {
            fileKey: string;
            fileName: string;
            mimeType: string | null;
            sizeBytes: number | null;
            sortOrder: number;
            uploadedDocumentId: string;
            url: string;
          }
        | null = null;

      if (data.imageDocumentId) {
        const document = await prisma.uploadedDocument.findUnique({
          where: { id: data.imageDocumentId },
        });

        if (
          !document ||
          document.ownerId !== user.id ||
          document.purpose !== UploadedDocumentPurpose.POST_IMAGE
        ) {
          return NextResponse.json({ error: "Image not found." }, { status: 400 });
        }

        fileCreate = {
          fileKey: document.fileKey,
          fileName: document.fileName,
          mimeType: document.mimeType,
          sizeBytes: document.sizeBytes,
          sortOrder: 0,
          uploadedDocumentId: document.id,
          url: document.url ?? "",
        };

        await prisma.uploadedDocument.update({
          where: { id: document.id },
          data: {
            processedAt: new Date(),
            processingStatus: UploadedDocumentProcessingStatus.READY,
          },
        });
      }

      const title = data.title?.trim() || UNTITLED_POST_TITLE;
      const resource = await prisma.resource.create({
        data: {
          authorId: user.id,
          description: data.text.trim() || null,
          kind: PostKind.TEXT,
          publishedAt: new Date(),
          slug: await getUniqueSlug(title),
          status: ResourceStatus.APPROVED,
          tags: [],
          title,
          universityId,
          visibility: ResourceVisibility.STUDENTS_ONLY,
          ...(fileCreate ? { files: { create: fileCreate } } : {}),
        },
        select: { id: true },
      });
      resourceId = resource.id;
    } else {
      if (data.kind === "QUIZ" && data.correctIndex >= data.options.length) {
        return NextResponse.json(
          { error: "Choose a valid correct option." },
          { status: 400 },
        );
      }

      const expiresAt =
        data.kind === "POLL" && data.expiresInHours
          ? new Date(Date.now() + data.expiresInHours * 60 * 60 * 1000)
          : null;
      const resource = await prisma.resource.create({
        data: {
          authorId: user.id,
          expiresAt,
          kind: data.kind === "POLL" ? PostKind.POLL : PostKind.QUIZ,
          publishedAt: new Date(),
          slug: await getUniqueSlug(data.question),
          status: ResourceStatus.APPROVED,
          tags: [],
          title: data.question.trim(),
          universityId,
          visibility: ResourceVisibility.STUDENTS_ONLY,
          ...(data.kind === "POLL"
            ? {
                pollOptions: {
                  create: data.options.map((text, index) => ({
                    sortOrder: index,
                    text,
                  })),
                },
              }
            : {
                quizOptions: {
                  create: data.options.map((text, index) => ({
                    isCorrect: index === data.correctIndex,
                    sortOrder: index,
                    text,
                  })),
                },
              }),
        },
        select: { id: true },
      });
      resourceId = resource.id;
    }

    const context = await getStudentHomeContext({ user });
    const item = await getStudentHomeFeedItemForResource({
      context,
      resourceId,
    });

    if (!item) {
      return NextResponse.json(
        { error: "Post was created but could not be loaded." },
        { status: 500 },
      );
    }

    return NextResponse.json({ item });
  } catch (error) {
    console.error("[student-create-post]", error);
    return NextResponse.json(
      { error: "Post creation is temporarily unavailable. Try again." },
      { status: 500 },
    );
  }
}
