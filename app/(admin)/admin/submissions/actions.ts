"use server";

import { revalidatePath } from "next/cache";

import {
  ModerationAction,
  ResourceStatus,
  ResourceVisibility,
  SubmissionStatus,
  UpdateType,
  UploadedDocumentProcessingStatus,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import {
  enqueueUploadedDocumentPreviews,
  enqueueUploadedDocumentProcessing,
} from "@/lib/document-processing-jobs";
import { retryUploadedDocumentThumbnail } from "@/lib/pdf-processing-service";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";
import { suggestResourceDescriptionForUploadedDocument } from "@/lib/resource-description-suggestions";
import { createStudentNotification } from "@/lib/student-notification-delivery";

type SubmissionActionResult = {
  message: string;
};

type SubmissionDescriptionGenerationResult = SubmissionActionResult & {
  generated: boolean;
};

type SubmissionAiProcessingResult = {
  message: string;
  status: string;
};

const APPROVABLE_DOCUMENT_STATUSES = new Set<UploadedDocumentProcessingStatus>([
  UploadedDocumentProcessingStatus.READY,
  UploadedDocumentProcessingStatus.READY_WITH_WARNINGS,
  UploadedDocumentProcessingStatus.OCR_REQUIRED,
  UploadedDocumentProcessingStatus.LOW_CONFIDENCE_EXTRACTION,
  UploadedDocumentProcessingStatus.UNSUPPORTED,
]);

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);

  return slug || "resource";
}

async function getSubmissionForReview(submissionId: string) {
  const submission = await prisma.resourceSubmission.findFirst({
    where: { id: submissionId, deletedAt: null },
    include: {
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          fileKey: true,
          fileName: true,
          id: true,
          mimeType: true,
          sizeBytes: true,
          sortOrder: true,
          uploadedDocument: {
            select: {
              id: true,
              processingStatus: true,
            },
          },
          uploadedDocumentId: true,
          url: true,
        },
      },
      submitter: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!submission) {
    throw new Error("Submission not found.");
  }

  return submission;
}

export async function approveSubmission(
  submissionId: string,
): Promise<SubmissionActionResult> {
  const admin = await requireAdminUser();
  const submission = await getSubmissionForReview(submissionId);

  if (submission.status === SubmissionStatus.REJECTED) {
    throw new Error("Rejected submissions cannot be approved again.");
  }

  if (submission.status === SubmissionStatus.APPROVED) {
    throw new Error("This submission has already been approved.");
  }

  const primaryDocument = submission.files[0]?.uploadedDocument;

  if (primaryDocument && !APPROVABLE_DOCUMENT_STATUSES.has(primaryDocument.processingStatus)) {
    if (primaryDocument.processingStatus === UploadedDocumentProcessingStatus.FAILED) {
      throw new Error("Document processing failed. Retry AI preparation before approval.");
    }

    throw new Error("This document is still processing. Wait for AI preparation to finish before approval.");
  }

  const fileName = submission.files[0]?.fileName ?? submission.title;
  const now = new Date();
  const slug = `${slugify(submission.title)}-${submission.id.slice(0, 8)}`;

  const resource = await prisma.$transaction(async (tx) => {
    const resource = await tx.resource.create({
      data: {
        authorId: submission.submitter.id,
        courseId: submission.courseId,
        courseLabel: submission.courseLabel,
        description: submission.description,
        files: {
          create: submission.files.map((file) => ({
            fileKey: file.fileKey,
            fileName: file.fileName,
            label: file.fileName,
            mimeType: file.mimeType,
            sizeBytes: file.sizeBytes,
            sortOrder: file.sortOrder,
            uploadedDocumentId: file.uploadedDocumentId,
            url: file.url,
          })),
        },
        metadata: {
          sourceSubmissionId: submission.id,
        },
        publishedAt: now,
        slug,
        status: ResourceStatus.APPROVED,
        tags: submission.tags,
        termId: submission.termId,
        title: submission.title,
        type: submission.type,
        universityId: submission.universityId,
        verifiedAt: now,
        verifiedById: admin.id,
        visibility: ResourceVisibility.STUDENTS_ONLY,
      },
      select: {
        id: true,
        slug: true,
      },
    });

    await tx.resourceModerationEvent.create({
      data: {
        action: ModerationAction.APPROVED,
        actorId: admin.id,
        metadata: {
          sourceSubmissionId: submission.id,
        },
        note: "Approved from student resource submission.",
        resourceId: resource.id,
      },
    });

    await tx.resourceSubmission.update({
      where: { id: submissionId },
      data: {
        reviewedAt: now,
        reviewedById: admin.id,
        reviewerNote: null,
        status: SubmissionStatus.APPROVED,
      },
    });

    return resource;
  });

  await createStudentNotification({
    actionUrl: `/student/home?document=${resource.slug}`,
    body: `${fileName} has been approved by an admin.`,
    metadata: {
      resourceId: resource.id,
      submissionId,
      status: SubmissionStatus.APPROVED,
    },
    title: "Submission approved",
    type: UpdateType.RESOURCE,
    userId: submission.submitter.id,
  });

  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submissionId}`);
  revalidatePath("/student/home");
  revalidatePath("/student/resources");
  revalidatePath("/student/courses");
  await invalidateCacheScopes([
    "student-home",
    "student-search", "mobile-search",
    "student-post",
    "student-resource",
    "student-course",
  ]);

  return {
    message: "Submission approved. The uploader was notified in-app.",
  };
}

export async function updateSubmissionDescription(
  submissionId: string,
  description: string,
): Promise<SubmissionActionResult> {
  await requireAdminUser();
  const nextDescription = description.replace(/\s+/g, " ").trim();

  if (nextDescription.length > 300) {
    throw new Error("Description must be 300 characters or fewer.");
  }

  const submission = await getSubmissionForReview(submissionId);

  if (submission.status === SubmissionStatus.WITHDRAWN) {
    throw new Error("Withdrawn submissions cannot be edited.");
  }

  await prisma.resourceSubmission.update({
    where: { id: submissionId },
    data: { description: nextDescription || null },
  });

  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submissionId}`);

  return {
    message: nextDescription
      ? "Submission description updated."
      : "Submission description cleared.",
  };
}

export async function retrySubmissionAiProcessing(
  submissionId: string,
): Promise<SubmissionAiProcessingResult> {
  await requireAdminUser();
  const submission = await getSubmissionForReview(submissionId);
  const document = submission.files[0]?.uploadedDocument;
  const uploadedDocumentId = document?.id;

  if (!uploadedDocumentId) {
    throw new Error("This submission has no uploaded document to process.");
  }

  const job = await enqueueUploadedDocumentProcessing(
    uploadedDocumentId,
    "admin-submission-retry",
    { force: true },
  );

  const refreshedDocument = await prisma.uploadedDocument.findUnique({
    where: { id: uploadedDocumentId },
    select: {
      processingStatus: true,
    },
  });

  if (!refreshedDocument) {
    throw new Error("Uploaded document was not found.");
  }

  revalidatePath(`/admin/submissions/${submissionId}`);

  if (job.queued) {
    return {
      message: "AI preparation was queued in the background.",
      status: "PENDING",
    };
  }

  return {
    message: job.reason,
    status: refreshedDocument.processingStatus,
  };
}

export async function retrySubmissionPreviewGeneration(
  submissionId: string,
): Promise<SubmissionAiProcessingResult> {
  await requireAdminUser();
  const submission = await getSubmissionForReview(submissionId);
  const uploadedDocumentId = submission.files[0]?.uploadedDocumentId;

  if (!uploadedDocumentId) {
    throw new Error("This submission has no uploaded document to generate feed images.");
  }

  const job = await enqueueUploadedDocumentPreviews(
    uploadedDocumentId,
    "admin-submission-preview-retry",
  );

  revalidatePath(`/admin/submissions/${submissionId}`);

  return {
    message: "reason" in job ? job.reason : "Feed image regeneration was queued.",
    status: job.queued ? "PENDING" : "FAILED",
  };
}

export async function retrySubmissionThumbnailGeneration(
  submissionId: string,
): Promise<SubmissionAiProcessingResult> {
  await requireAdminUser();
  const submission = await getSubmissionForReview(submissionId);
  const uploadedDocumentId = submission.files[0]?.uploadedDocumentId;

  if (!uploadedDocumentId) {
    throw new Error("This submission has no uploaded document to thumbnail.");
  }

  await retryUploadedDocumentThumbnail({
    source: "admin-submission-thumbnail-retry",
    uploadedDocumentId,
  });

  revalidatePath(`/admin/submissions/${submissionId}`);

  return {
    message: "Thumbnail was regenerated.",
    status: "READY",
  };
}

export async function generateSubmissionDescription(
  submissionId: string,
): Promise<SubmissionDescriptionGenerationResult> {
  await requireAdminUser();
  const submission = await getSubmissionForReview(submissionId);
  const uploadedDocumentId = submission.files[0]?.uploadedDocument?.id;

  console.info("[submission-description-generation] requested", {
    hasPreviousDescription: Boolean(submission.description?.trim()),
    submissionId,
    uploadedDocumentId,
  });

  if (!uploadedDocumentId) {
    throw new Error("This submission has no processed document to read from.");
  }

  const result = await suggestResourceDescriptionForUploadedDocument(
    uploadedDocumentId,
    {
      overwriteExisting: true,
      previousDescription: submission.description,
    },
  );

  if (result.status === "skipped") {
    console.warn("[submission-description-generation] skipped", {
      reason: result.reason,
      submissionId,
      uploadedDocumentId,
    });

    return {
      generated: false,
      message: result.reason,
    };
  }

  await prisma.resourceSubmission.update({
    where: { id: submissionId },
    data: { description: result.description },
  });

  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submissionId}`);

  console.info("[submission-description-generation] generated", {
    submissionId,
    uploadedDocumentId,
  });

  return {
    generated: true,
    message: "Description generated from the processed document.",
  };
}

export async function rejectSubmission(
  submissionId: string,
  reason: string,
): Promise<SubmissionActionResult> {
  const reviewerNote = reason.trim();
  const admin = await requireAdminUser();

  if (!reviewerNote) {
    throw new Error("A rejection reason is required.");
  }

  const submission = await getSubmissionForReview(submissionId);

  if (submission.status === SubmissionStatus.APPROVED) {
    throw new Error("Approved submissions cannot be rejected from the review queue.");
  }

  if (submission.status === SubmissionStatus.REJECTED) {
    throw new Error("This submission has already been rejected.");
  }

  const fileName = submission.files[0]?.fileName ?? submission.title;

  await prisma.resourceSubmission.update({
    where: { id: submissionId },
    data: {
      reviewerNote,
      reviewedAt: new Date(),
      reviewedById: admin.id,
      status: SubmissionStatus.REJECTED,
    },
  });

  await createStudentNotification({
    actionUrl: "/student/home",
    body: `${fileName} was rejected. Reason: ${reviewerNote}`,
    metadata: {
      reason: reviewerNote,
      submissionId,
      status: SubmissionStatus.REJECTED,
    },
    title: "Submission rejected",
    type: UpdateType.RESOURCE,
    userId: submission.submitter.id,
  });

  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submissionId}`);

  return {
    message: "Submission rejected. The uploader was notified in-app.",
  };
}
