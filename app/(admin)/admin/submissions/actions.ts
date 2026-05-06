"use server";

import { revalidatePath } from "next/cache";

import { SubmissionStatus, UpdateType } from "@/app/generated/prisma/client";
import {
  sendSubmissionApprovedEmail,
  sendSubmissionRejectedEmail,
} from "@/lib/email/send-submission-review-email";
import prisma from "@/lib/prisma";

type SubmissionActionResult = {
  emailSent: boolean;
  message: string;
};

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
        take: 1,
        select: { fileName: true },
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
  const submission = await getSubmissionForReview(submissionId);

  if (submission.status === SubmissionStatus.REJECTED) {
    throw new Error("Rejected submissions cannot be approved again.");
  }

  if (submission.status === SubmissionStatus.APPROVED) {
    throw new Error("This submission has already been approved.");
  }

  const fileName = submission.files[0]?.fileName ?? submission.title;
  const uploaderName = formatUserName(submission.submitter);

  await prisma.$transaction([
    prisma.resourceSubmission.update({
      where: { id: submissionId },
      data: {
        reviewerNote: null,
        reviewedAt: new Date(),
        status: SubmissionStatus.APPROVED,
      },
    }),
    prisma.notification.create({
      data: {
        actionUrl: "/student/updates",
        body: `${fileName} has been approved by an admin.`,
        metadata: {
          submissionId,
          status: SubmissionStatus.APPROVED,
        },
        title: "Submission approved",
        type: UpdateType.RESOURCE,
        userId: submission.submitter.id,
      },
    }),
  ]);

  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${submissionId}`);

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
        actionUrl: "/student/updates",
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
