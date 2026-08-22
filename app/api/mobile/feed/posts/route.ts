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
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import { hydrateMobileResources, mobileResourceInclude } from "@/lib/mobile-home-feed";
import prisma from "@/lib/prisma";
import { createPostSchema } from "@/lib/resource-upload-validation";

/** Must match the literal check in studora-mobile's PostContent.tsx (TextBlock) — that's what hides this placeholder instead of rendering it as a real title. */
export const UNTITLED_POST_TITLE = "Untitled post";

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

/**
 * Lightweight compose-flow post creation (text/image/poll/quiz) — a sibling
 * to the document-upload pipeline (upload/request-url + upload/confirm),
 * not a replacement. Unlike document uploads, these publish immediately
 * (status APPROVED, no ResourceSubmission review queue) since they're social
 * posts, not documents needing verification.
 */
export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-create-post:${clerkId}`,
      limit: 8,
      message: "You're posting too fast. Try again in a bit.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true } } },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const universityId = user.studentProfile?.universityId;
    if (!universityId) {
      return NextResponse.json({ error: "Complete onboarding before posting." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = createPostSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid post." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.kind === "TEXT") {
      if (!data.text && !data.imageDocumentId) {
        return NextResponse.json({ error: "Write something or attach a photo." }, { status: 400 });
      }

      let fileCreate:
        | { fileKey: string; fileName: string; mimeType: string | null; sizeBytes: number | null; sortOrder: number; uploadedDocumentId: string; url: string }
        | null = null;

      if (data.imageDocumentId) {
        const document = await prisma.uploadedDocument.findUnique({ where: { id: data.imageDocumentId } });

        if (!document || document.ownerId !== user.id || document.purpose !== UploadedDocumentPurpose.POST_IMAGE) {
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
          data: { processingStatus: UploadedDocumentProcessingStatus.READY, processedAt: new Date() },
        });
      }

      // Resource.title is a required DB column, but a discussion post's title is
      // genuinely optional in the compose UI. Falling back to a slice of the body
      // (the old behavior) made the title just repeat the start of the
      // description on screen — UNTITLED_POST_TITLE is a sentinel the mobile
      // client checks for and hides, instead of ever synthesizing fake content.
      const title = data.title?.trim() || UNTITLED_POST_TITLE;
      const slug = await getUniqueSlug(title);

      const resource = await prisma.resource.create({
        data: {
          authorId: user.id,
          universityId,
          title,
          slug,
          description: data.text.trim() || null,
          kind: PostKind.TEXT,
          status: ResourceStatus.APPROVED,
          visibility: ResourceVisibility.STUDENTS_ONLY,
          publishedAt: new Date(),
          tags: [],
          ...(fileCreate ? { files: { create: fileCreate } } : {}),
        },
        include: mobileResourceInclude,
      });

      const [hydrated] = await hydrateMobileResources([resource], user.id);
      return NextResponse.json(hydrated);
    }

    // POLL / QUIZ share the same options shape — only what happens with
    // correctIndex (and the resulting relation) differs.
    const slug = await getUniqueSlug(data.question);
    const expiresAt =
      data.kind === "POLL" && data.expiresInHours
        ? new Date(Date.now() + data.expiresInHours * 60 * 60 * 1000)
        : null;

    if (data.kind === "QUIZ" && data.correctIndex >= data.options.length) {
      return NextResponse.json({ error: "Choose a valid correct option." }, { status: 400 });
    }

    const resource = await prisma.resource.create({
      data: {
        authorId: user.id,
        universityId,
        title: data.question.trim(),
        slug,
        kind: data.kind === "POLL" ? PostKind.POLL : PostKind.QUIZ,
        status: ResourceStatus.APPROVED,
        visibility: ResourceVisibility.STUDENTS_ONLY,
        publishedAt: new Date(),
        expiresAt,
        tags: [],
        ...(data.kind === "POLL"
          ? { pollOptions: { create: data.options.map((text, index) => ({ text, sortOrder: index })) } }
          : {
              quizOptions: {
                create: data.options.map((text, index) => ({ text, sortOrder: index, isCorrect: index === data.correctIndex })),
              },
            }),
      },
      include: mobileResourceInclude,
    });

    const [hydrated] = await hydrateMobileResources([resource], user.id);
    return NextResponse.json(hydrated);
  } catch (error: unknown) {
    console.error("[mobile-create-post]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
