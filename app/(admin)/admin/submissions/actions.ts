"use server";

import { revalidatePath } from "next/cache";

import {
  ModerationAction,
  ResourceStatus,
  ResourceVisibility,
  SubmissionStatus,
  UpdateType,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import {
  sendSubmissionApprovedEmail,
  sendSubmissionRejectedEmail,
} from "@/lib/email/send-submission-review-email";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";

type SubmissionActionResult = {
  emailSent: boolean;
  message: string;
};

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);

  return slug || "resource";
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
}

async function getSubmissionForReview(submissionId: string) {
  const submission = await prisma.resourceSubmission.findFirst({
    where: { id: submissionId, deletedAt: null },
    include: {
      course: { select: { code: true } },
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          fileKey: true,
          fileName: true,
          id: true,
          mimeType: true,
          sizeBytes: true,
          sortOrder: true,
          uploadedDocumentId: true,
          url: true,
        },
      },
      submitter: {
        select: {
          email: true,
          firstName: true,
          id: true,
          lastName: true,
          username: true,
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

  const fileName = submission.files[0]?.fileName ?? submission.title;
  const uploaderName = formatUserName(submission.submitter);
  const now = new Date();
  const slug = `${slugify(submission.title)}-${submission.id.slice(0, 8)}`;

  await prisma.$transaction(async (tx) => {
    const resource = await tx.resource.create({
      data: {
        authorId: submission.submitter.id,
        courseId: submission.courseId,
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

    await tx.notification.create({
      data: {
        actionUrl: `/student/resource/${resource.slug}`,
        body: `${fileName} has been approved by an admin.`,
        metadata: {
          resourceId: resource.id,
          submissionId,
          status: SubmissionStatus.APPROVED,
        },
        title: "Submission approved",
        type: UpdateType.RESOURCE,
        userId: submission.submitter.id,
      },
    });
  });

  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submissionId}`);
  revalidatePath("/student/home");
  revalidatePath("/student/resources");
  revalidatePath("/student/courses");
  await invalidateCacheScopes([
    "student-home",
    "student-search",
    "student-post",
    "student-resource",
    "student-course",
  ]);

  try {
    await sendSubmissionApprovedEmail({
      courseCode: submission.course?.code ?? "",
      recipientEmail: submission.submitter.email,
      recipientName: uploaderName,
      submissionTitle: fileName,
    });

    return {
      emailSent: true,
      message: "Submission approved. The uploader was emailed and notified in-app.",
    };
  } catch (error) {
    return {
      emailSent: false,
      message:
        error instanceof Error
          ? `Submission approved and in-app notification sent, but email failed: ${error.message}`
          : "Submission approved and in-app notification sent, but email failed.",
    };
  }
}

export async function rejectSubmission(
  submissionId: string,
  reason: string,
): Promise<SubmissionActionResult> {
  const reviewerNote = reason.trim();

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
  const uploaderName = formatUserName(submission.submitter);

  await prisma.$transaction([
    prisma.resourceSubmission.update({
      where: { id: submissionId },
      data: {
        reviewerNote,
        reviewedAt: new Date(),
        status: SubmissionStatus.REJECTED,
      },
    }),
    prisma.notification.create({
      data: {
        actionUrl: "/student/home/upload",
        body: `${fileName} was rejected. Reason: ${reviewerNote}`,
        metadata: {
          reason: reviewerNote,
          submissionId,
          status: SubmissionStatus.REJECTED,
        },
        title: "Submission rejected",
        type: UpdateType.RESOURCE,
        userId: submission.submitter.id,
      },
    }),
  ]);

  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submissionId}`);

  try {
    await sendSubmissionRejectedEmail({
      courseCode: submission.course?.code ?? "",
      reason: reviewerNote,
      recipientEmail: submission.submitter.email,
      recipientName: uploaderName,
      submissionTitle: fileName,
    });

    return {
      emailSent: true,
      message: "Submission rejected. The uploader was emailed and notified in-app.",
    };
  } catch (error) {
    return {
      emailSent: false,
      message:
        error instanceof Error
          ? `Submission rejected and in-app notification sent, but email failed: ${error.message}`
          : "Submission rejected and in-app notification sent, but email failed.",
    };
  }
}
