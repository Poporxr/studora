"use server";

import { revalidatePath } from "next/cache";

import {
  AuditAction,
  ContentModerationDecision,
  ContentModerationStatus,
  ContentModerationTargetType,
  ModerationAction,
  ResourceStatus,
  UploadedDocumentProcessingStatus,
  UpdateType,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import { moderateProfileImageCandidate, moderateResourcePost } from "@/lib/moderation/reviews";
import { moderationMetadata } from "@/lib/moderation/policy";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";
import { createStudentNotification } from "@/lib/student-notification-delivery";

export type ModerationActionState = { message: string; ok: boolean };

const actionError = (message: string): ModerationActionState => ({ message, ok: false });
const actionSuccess = (message: string): ModerationActionState => ({ message, ok: true });

function normalizeDecision(value: FormDataEntryValue | null) {
  const decision = typeof value === "string" ? value.toUpperCase() : "";
  return decision === "APPROVED" || decision === "REJECTED" || decision === "NEEDS_REVIEW" ? decision : null;
}

function trimText(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function targetLabel(review: { resourceId: string | null; uploadedDocumentId: string | null }) {
  if (review.resourceId) return "post";
  if (review.uploadedDocumentId) return "profile photo";
  return "content";
}

async function getReview(reviewId: string) {
  return prisma.contentModerationReview.findUnique({
    where: { id: reviewId },
    include: {
      resource: { select: { id: true, title: true, status: true, authorId: true } },
      uploadedDocument: { select: { id: true, fileName: true, ownerId: true, processingStatus: true, url: true } },
      user: { select: { id: true, email: true, firstName: true, lastName: true, imageUrl: true } },
    },
  });
}

async function notifyUser({ body, metadata, title, userId }: { body: string; metadata?: Record<string, unknown>; title: string; userId: string }) {
  await createStudentNotification({
    actionUrl: "/student/settings/community-guidelines",
    body,
    metadata: moderationMetadata(metadata ?? {}),
    title,
    type: UpdateType.SYSTEM,
    userId,
  });
}

async function applyModerationReviewDecision(formData: FormData): Promise<ModerationActionState> {
  const reviewId = trimText(formData.get("reviewId"));
  const decision = normalizeDecision(formData.get("decision"));
  const note = trimText(formData.get("note"));

  if (!reviewId || !decision) return actionError("Choose a valid moderation decision.");
  if ((decision === "REJECTED" || decision === "NEEDS_REVIEW") && note.length < 8) {
    return actionError("Add a clear moderation note before applying this decision.");
  }

  const admin = await requireAdminUser();
  const review = await getReview(reviewId);
  if (!review) return actionError("Moderation review not found.");
  if (review.status === ContentModerationStatus.APPROVED || review.status === ContentModerationStatus.REJECTED) {
    return actionError("This moderation review already has a final decision.");
  }

  const userId = review.userId ?? review.resource?.authorId ?? review.uploadedDocument?.ownerId;
  const label = targetLabel(review);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.contentModerationReview.update({
      where: { id: review.id },
      data: {
        decision: decision === "APPROVED" ? ContentModerationDecision.APPROVED : decision === "REJECTED" ? ContentModerationDecision.REJECTED : ContentModerationDecision.NEEDS_REVIEW,
        reason: note || review.reason,
        reviewedAt: now,
        status: decision === "APPROVED" ? ContentModerationStatus.APPROVED : decision === "REJECTED" ? ContentModerationStatus.REJECTED : ContentModerationStatus.NEEDS_REVIEW,
      },
    });

    if (review.resourceId) {
      await tx.resource.update({
        where: { id: review.resourceId },
        data: {
          publishedAt: decision === "APPROVED" ? now : review.resource?.status === ResourceStatus.APPROVED ? undefined : null,
          rejectedReason: decision === "REJECTED" ? note : null,
          status: decision === "APPROVED" ? ResourceStatus.APPROVED : decision === "REJECTED" ? ResourceStatus.REJECTED : ResourceStatus.PENDING_REVIEW,
        },
      });

      await tx.resourceModerationEvent.create({
        data: {
          action: decision === "APPROVED" ? ModerationAction.APPROVED : decision === "REJECTED" ? ModerationAction.REJECTED : ModerationAction.CHANGES_REQUESTED,
          actorId: admin.id,
          metadata: moderationMetadata({ decision, reviewId: review.id, source: "admin" }),
          note: note || `Admin marked moderation review ${decision.toLowerCase()}.`,
          resourceId: review.resourceId,
        },
      });
    }

    if (review.uploadedDocumentId) {
      await tx.uploadedDocument.update({
        where: { id: review.uploadedDocumentId },
        data: {
          deletedAt: decision === "REJECTED" ? now : null,
          processingError: decision === "REJECTED" ? note : null,
          processingStatus: decision === "APPROVED" ? UploadedDocumentProcessingStatus.READY : decision === "REJECTED" ? UploadedDocumentProcessingStatus.FAILED : UploadedDocumentProcessingStatus.PENDING,
          processedAt: decision === "APPROVED" ? now : null,
        },
      });

      if (decision === "APPROVED" && review.uploadedDocument?.url && userId) {
        await tx.user.update({ where: { id: userId }, data: { imageUrl: review.uploadedDocument.url } });
      }

      if (decision === "REJECTED" && review.uploadedDocument?.url && userId && review.user?.imageUrl === review.uploadedDocument.url) {
        await tx.user.update({ where: { id: userId }, data: { imageUrl: null } });
      }
    }

    await tx.auditLog.create({
      data: {
        action: decision === "APPROVED" ? AuditAction.APPROVE : decision === "REJECTED" ? AuditAction.REJECT : AuditAction.UPDATE,
        actorId: admin.id,
        after: { decision, note: note || null, status: decision },
        before: { decision: review.decision, status: review.status },
        entityId: review.id,
        entityType: "ContentModerationReview",
      },
    });
  });

  if (userId && decision !== "APPROVED") {
    await notifyUser({
      body: decision === "REJECTED"
        ? `Your ${label} was removed after review. Reason: ${note}`
        : `Your ${label} needs additional moderation review. ${note}`,
      metadata: { decision, reviewId: review.id, target: label },
      title: decision === "REJECTED" ? "Content removed" : "Content under review",
      userId,
    });
  }

  await invalidateCacheScopes(["student-home", "student-search", "mobile-search", "student-post", "student-resource"]);
  revalidatePath("/admin/moderation");
  revalidatePath(`/admin/moderation/${review.id}`);
  if (review.resourceId) revalidatePath(`/admin/resources/${review.resourceId}`);
  if (userId) revalidatePath(`/admin/users/${userId}`);
  return actionSuccess(decision === "APPROVED" ? "Content approved." : decision === "REJECTED" ? "Content removed and the user was notified." : "Content moved to review and the user was notified.");
}

async function sendModerationUserNotification(formData: FormData): Promise<ModerationActionState> {
  const reviewId = trimText(formData.get("reviewId"));
  const message = trimText(formData.get("message"));

  if (!reviewId) return actionError("Invalid moderation notification.");
  if (message.length < 8) return actionError("Write a clear notification message.");

  await requireAdminUser();
  const review = await getReview(reviewId);
  if (!review) return actionError("Moderation review not found.");
  const userId = review.userId ?? review.resource?.authorId ?? review.uploadedDocument?.ownerId;
  if (!userId) return actionError("This review is not attached to a user.");

  await notifyUser({
    body: message,
    metadata: { reviewId: review.id, target: targetLabel(review) },
    title: "Moderation update",
    userId,
  });

  revalidatePath(`/admin/moderation/${review.id}`);
  return actionSuccess("Notification sent.");
}

async function runModerationRetry(formData: FormData): Promise<ModerationActionState> {
  const reviewId = trimText(formData.get("reviewId"));
  if (!reviewId) return actionError("Invalid moderation retry.");

  await requireAdminUser();
  const review = await getReview(reviewId);
  if (!review) return actionError("Moderation review not found.");
  if (review.status !== ContentModerationStatus.FAILED) {
    return actionError("Only failed Hive checks can be retried.");
  }

  if (review.targetType === ContentModerationTargetType.RESOURCE && review.resourceId) {
    await moderateResourcePost(review.resourceId, { reviewId: review.id });
  } else if (review.targetType === ContentModerationTargetType.UPLOADED_DOCUMENT && review.uploadedDocumentId) {
    const userId = review.userId ?? review.uploadedDocument?.ownerId;
    if (!userId) return actionError("This profile image review is missing a user.");
    await moderateProfileImageCandidate({ documentId: review.uploadedDocumentId, userId });
  } else {
    return actionError("This moderation target cannot be retried.");
  }

  revalidatePath("/admin/moderation");
  revalidatePath(`/admin/moderation/${review.id}`);
  return actionSuccess("Hive check completed.");
}

function unexpectedActionError(action: string, error: unknown) {
  console.error(`[admin-moderation] ${action} failed`, {
    error: error instanceof Error ? error.message : String(error),
  });
  return actionError("The action could not be completed. Try again or check the server logs.");
}

export async function updateModerationReviewDecision(
  _state: ModerationActionState,
  formData: FormData,
): Promise<ModerationActionState> {
  try {
    return await applyModerationReviewDecision(formData);
  } catch (error) {
    return unexpectedActionError("decision", error);
  }
}

export async function notifyModerationUser(
  _state: ModerationActionState,
  formData: FormData,
): Promise<ModerationActionState> {
  try {
    return await sendModerationUserNotification(formData);
  } catch (error) {
    return unexpectedActionError("notification", error);
  }
}

export async function retryModerationReview(
  _state: ModerationActionState,
  formData: FormData,
): Promise<ModerationActionState> {
  try {
    return await runModerationRetry(formData);
  } catch (error) {
    return unexpectedActionError("retry", error);
  }
}

