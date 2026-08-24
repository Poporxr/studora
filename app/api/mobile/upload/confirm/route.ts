import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { resourceUploadTextSchema } from "@/lib/resource-upload-validation";
import { ResourceType, UpdateType } from "@/app/generated/prisma/client";
import { createStudentNotification } from "@/lib/student-notification-delivery";
import {
  enqueueUploadedDocumentPreviews,
  enqueueUploadedDocumentProcessing,
} from "@/lib/document-processing-jobs";

// Crowdsourced (isVerified: false) courses auto-promote once this many
// submissions have used them — a lightweight community-usage signal alongside
// admin approval, per the original guardrail proposal.
const COURSE_AUTO_VERIFY_USAGE_THRESHOLD = 5;

const resourceTypeByCategory: Record<string, ResourceType> = {
  Assignment: ResourceType.ASSIGNMENT,
  "Assignment Solution": ResourceType.ASSIGNMENT_SOLUTION,
  "Cheat Sheet": ResourceType.CHEAT_SHEET,
  "Code Template": ResourceType.CODE_TEMPLATE,
  Handout: ResourceType.HANDOUT,
  "Lab Manual": ResourceType.LAB_MANUAL,
  "Lecture Notes": ResourceType.LECTURE_NOTE,
  "Past Question Solution": ResourceType.PAST_QUESTION_SOLUTION,
  "Past Questions": ResourceType.PAST_QUESTION,
  Slides: ResourceType.SLIDE,
  "Student Notes": ResourceType.STUDENT_NOTE,
  Textbook: ResourceType.TEXTBOOK,
};

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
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
      select: { id: true, studentProfile: { select: { universityId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const universityId = user.studentProfile?.universityId;
    if (!universityId) {
      return NextResponse.json(
        { error: "Complete onboarding before uploading resources." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const { documentId, category, courseId, courseLabel, description, semester, title } = body;

    if (!documentId) {
      return NextResponse.json({ error: "documentId is required" }, { status: 400 });
    }

    const parsedFields = resourceUploadTextSchema.safeParse({
      category: typeof category === "string" ? category : "",
      courseId: typeof courseId === "string" ? courseId : "",
      courseLabel: typeof courseLabel === "string" ? courseLabel : undefined,
      description: typeof description === "string" ? description : "",
      semester: typeof semester === "string" ? semester : "",
      title: typeof title === "string" ? title : "",
    });

    if (!parsedFields.success) {
      return NextResponse.json(
        { error: parsedFields.error.issues[0]?.message ?? "Invalid upload details." },
        { status: 400 }
      );
    }

    const document = await prisma.uploadedDocument.findUnique({
      where: { id: documentId }
    });

    if (!document || document.ownerId !== user.id) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Verify course
    const course = parsedFields.data.courseId
      ? await prisma.course.findFirst({
          where: {
            id: parsedFields.data.courseId,
            isActive: true,
            deletedAt: null,
            universityId,
          },
          select: { code: true, id: true, isVerified: true, usageCount: true },
        })
      : null;

    if (parsedFields.data.courseId && !course) {
      return NextResponse.json({ error: "Selected course was not found." }, { status: 400 });
    }

    const submission = await prisma.$transaction(async (tx) => {
      // Create the resource submission so it appears in the review queue.
      const created = await tx.resourceSubmission.create({
        data: {
          courseId: course?.id ?? null,
          courseLabel: parsedFields.data.courseLabel || null,
          description: parsedFields.data.description,
          submitterId: user.id,
          tags: [parsedFields.data.category, parsedFields.data.semester].filter(Boolean),
          title: parsedFields.data.title,
          type: resourceTypeByCategory[parsedFields.data.category] ?? ResourceType.OTHER,
          universityId,
          files: {
            create: {
              fileKey: document.fileKey,
              fileName: document.fileName,
              mimeType: document.mimeType,
              sizeBytes: document.sizeBytes,
              sortOrder: 0,
              uploadedDocumentId: document.id,
              url: document.url ?? "",
            },
          },
        },
        select: {
          id: true,
          status: true,
        },
      });

      // 3. Community-usage signal for crowdsourced courses — auto-promote once
      // enough students have tagged a resource with it.
      if (course) {
        const nextUsageCount = course.usageCount + 1;
        await tx.course.update({
          where: { id: course.id },
          data: {
            usageCount: nextUsageCount,
            ...(!course.isVerified && nextUsageCount >= COURSE_AUTO_VERIFY_USAGE_THRESHOLD
              ? { isVerified: true }
              : {}),
          },
        });
      }

      return created;
    });

    const processingJob = await enqueueUploadedDocumentProcessing(
      document.id,
      "student-submission-upload",
    ).catch((error) => {
      console.error("Mobile resource upload document processing enqueue failed", error);
      return {
        queued: false as const,
        reason: "AI preparation could not be queued.",
      };
    });
    const previewJob = await enqueueUploadedDocumentPreviews(
      document.id,
      "student-submission-preview",
    ).catch((error) => {
      console.error("Mobile resource upload document preview enqueue failed", error);
      return {
        queued: false as const,
        reason: "Document previews could not be queued.",
      };
    });

    try {
      await createStudentNotification({
        actionUrl: "/student/home", // Can be handled gracefully by mobile Deep Linking
        body: `${parsedFields.data.title} was submitted.`,
        metadata: {
          category: parsedFields.data.category,
          courseCode: course?.code ?? "",
          previewsQueued: previewJob.queued,
          processingQueued: processingJob.queued,
          submissionId: submission.id,
          status: submission.status,
        },
        title: "Resource submitted",
        type: UpdateType.RESOURCE,
        userId: user.id,
      });
    } catch (notificationError) {
      console.error("Resource upload completion in-app notification failed", notificationError);
    }

    return NextResponse.json({
      processingQueued: processingJob.queued,
      processingQueueMessage: processingJob.queued
        ? "Document processing was queued."
        : processingJob.reason,
      previewsQueued: previewJob.queued,
      success: true,
      submission,
    });
  } catch (error: unknown) {
    console.error("[mobile-upload-confirm]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
