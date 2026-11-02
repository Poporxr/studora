import {
  ContentModerationDecision,
  ContentModerationStatus,
  ContentModerationTargetType,
  ModerationAction,
  PostKind,
  Prisma,
  ResourceStatus,
  UploadedDocumentProcessingStatus,
  UploadedDocumentPurpose,
  UserStatus,
  UpdateType,
  ViolationAction,
} from "@/app/generated/prisma/client";
import { submitHiveTextSync, submitHiveVisualSync } from "@/lib/moderation/hive";
import { evaluateModerationSignals, moderationMetadata, type ModerationPolicyResult } from "@/lib/moderation/policy";
import prisma from "@/lib/prisma";
import { createStudentNotification } from "@/lib/student-notification-delivery";

const VIOLATION_WINDOW_DAYS = 365;
const FINAL_WARNING_THRESHOLD = 6;
const SUSPENSION_THRESHOLD = 9;
const DEACTIVATION_THRESHOLD = 12;
const GUIDELINES_URL = "/student/settings/community-guidelines";

function expiresAt(now = new Date()) {
  return new Date(now.getTime() + VIOLATION_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

function publicReason(result: ModerationPolicyResult) {
  return result.reason ?? "Community guidelines";
}

function notificationBody({ currentScore, points, reason }: { currentScore: number; points: number; reason: string }) {
  const band = currentScore >= SUSPENSION_THRESHOLD ? "account restriction" : currentScore >= FINAL_WARNING_THRESHOLD ? "final warning" : "warning";
  return `Reason: ${reason}. This added ${points} violation point${points === 1 ? "" : "s"}. Your current rolling moderation score is ${currentScore}, which is in the ${band} range. Points expire after 365 days when there are no further violations.`;
}

async function rollingScore(userId: string, tx: Prisma.TransactionClient = prisma) {
  const aggregate = await tx.userViolationEvent.aggregate({
    _sum: { points: true },
    where: {
      expiresAt: { gt: new Date() },
      userId,
    },
  });

  return aggregate._sum.points ?? 0;
}

function actionForScore(score: number, result: ModerationPolicyResult) {
  if (score >= DEACTIVATION_THRESHOLD) return ViolationAction.DEACTIVATED;
  if (score >= SUSPENSION_THRESHOLD || result.severity === "severe") return ViolationAction.SUSPENDED;
  if (score >= FINAL_WARNING_THRESHOLD) return ViolationAction.FINAL_WARNING;
  return ViolationAction.WARNED;
}

async function applyViolation({
  reviewId,
  resourceId,
  result,
  targetLabel,
  uploadedDocumentId,
  userId,
}: {
  reviewId: string;
  resourceId?: string | null;
  result: ModerationPolicyResult;
  targetLabel: "post" | "profile photo";
  uploadedDocumentId?: string | null;
  userId: string;
}) {
  if (result.points <= 0 || !result.category) return;

  const reason = publicReason(result);
  const outcome = await prisma.$transaction(async (tx) => {
    const previousScore = await rollingScore(userId, tx);
    const projectedScore = previousScore + result.points;
    const action = actionForScore(projectedScore, result);

    await tx.userViolationEvent.create({
      data: {
        action,
        category: result.category!,
        expiresAt: expiresAt(),
        metadata: moderationMetadata({ score: result.maxScore, severity: result.severity, signals: result.signals.slice(0, 10) }),
        points: result.points,
        reason,
        resourceId: resourceId ?? null,
        reviewId,
        uploadedDocumentId: uploadedDocumentId ?? null,
        userId,
      },
    });

    if (action === ViolationAction.DEACTIVATED) {
      await tx.user.update({ where: { id: userId }, data: { status: UserStatus.DEACTIVATED } });
    } else if (action === ViolationAction.SUSPENDED) {
      await tx.user.update({ where: { id: userId }, data: { status: UserStatus.SUSPENDED } });
    }

    return { action, projectedScore };
  });

  await createStudentNotification({
    actionUrl: GUIDELINES_URL,
    body: notificationBody({ currentScore: outcome.projectedScore, points: result.points, reason }),
    metadata: moderationMetadata({
      action: outcome.action,
      category: result.category,
      currentScore: outcome.projectedScore,
      points: result.points,
      resourceId,
      target: targetLabel,
      uploadedDocumentId,
    }),
    title: targetLabel === "post" ? "Your post was removed" : "Your profile photo was not approved",
    type: UpdateType.SYSTEM,
    userId,
  });
}

async function finalizeReview({
  reviewId,
  result,
  response,
  taskId,
}: {
  reviewId: string;
  result: ModerationPolicyResult;
  response: unknown;
  taskId?: string;
}) {
  return prisma.contentModerationReview.update({
    data: {
      decision: result.shouldReject ? ContentModerationDecision.REJECTED : ContentModerationDecision.APPROVED,
      metadata: moderationMetadata({ hive: response, signals: result.signals.slice(0, 20) }),
      points: result.points,
      policyCategory: result.category,
      providerResponseId: taskId,
      providerTaskId: taskId,
      reason: result.reason,
      reviewedAt: new Date(),
      score: result.maxScore,
      status: result.shouldReject ? ContentModerationStatus.REJECTED : ContentModerationStatus.APPROVED,
    },
    where: { id: reviewId },
  });
}

async function failReview(reviewId: string, error: string) {
  return prisma.contentModerationReview.update({
    data: {
      metadata: moderationMetadata({ error }),
      reason: error,
      status: ContentModerationStatus.FAILED,
      submittedAt: new Date(),
    },
    where: { id: reviewId },
  });
}

async function createReview(data: Prisma.ContentModerationReviewCreateInput) {
  return prisma.contentModerationReview.create({ data });
}

async function prepareResourceReview({
  checks,
  resourceId,
  reviewId,
  userId,
}: {
  checks: Array<{ kind: "text" | "visual"; label: string; value: string }>;
  resourceId: string;
  reviewId?: string;
  userId: string;
}) {
  const existing = reviewId
    ? await prisma.contentModerationReview.findFirst({
        where: { id: reviewId, resourceId, targetType: ContentModerationTargetType.RESOURCE },
      })
    : await prisma.contentModerationReview.findFirst({
        orderBy: { createdAt: "desc" },
        where: { resourceId, targetType: ContentModerationTargetType.RESOURCE },
      });

  const data = {
    decision: null,
    metadata: moderationMetadata({ checks: checks.map(({ kind, label }) => ({ kind, label })) }),
    points: 0,
    policyCategory: null,
    providerProjectId: "hive-v3",
    providerResponseId: null,
    providerTaskId: null,
    reason: null,
    reviewedAt: null,
    score: null,
    status: ContentModerationStatus.PENDING,
    submittedAt: new Date(),
  } satisfies Prisma.ContentModerationReviewUncheckedUpdateInput;

  if (existing) {
    return prisma.contentModerationReview.update({ data, where: { id: existing.id } });
  }

  return createReview({
    providerProjectId: "hive-v3",
    resource: { connect: { id: resourceId } },
    status: ContentModerationStatus.PENDING,
    submittedAt: new Date(),
    targetId: resourceId,
    targetType: ContentModerationTargetType.RESOURCE,
    user: { connect: { id: userId } },
    metadata: moderationMetadata({ checks: checks.map(({ kind, label }) => ({ kind, label })) }),
  });
}

export async function moderateResourcePost(resourceId: string, options: { reviewId?: string } = {}) {
  const resource = await prisma.resource.findUnique({
    include: { files: true },
    where: { id: resourceId },
  });

  if (
    !resource ||
    !resource.authorId ||
    (resource.kind !== PostKind.TEXT && resource.kind !== PostKind.POLL && resource.kind !== PostKind.QUIZ)
  ) return;

  const checks: Array<{ kind: "text" | "visual"; label: string; value: string }> = [];
  if (resource.files.some((file) => file.mimeType?.startsWith("image/") && !file.url)) {
    await prisma.resource.update({
      where: { id: resource.id },
      data: { publishedAt: null, status: ResourceStatus.PENDING_REVIEW },
    });
    throw new Error("Post image cannot be reviewed without an accessible URL.");
  }
  const text = [resource.title, resource.description].filter(Boolean).join("\n").trim();
  if (text && text !== "Untitled post") checks.push({ kind: "text", label: "post_text", value: text });
  for (const file of resource.files) {
    if (file.url && file.mimeType?.startsWith("image/")) checks.push({ kind: "visual", label: "post_image", value: file.url });
  }

  if (checks.length === 0) {
    await prisma.resource.update({ where: { id: resource.id }, data: { publishedAt: new Date(), status: ResourceStatus.APPROVED } });
    await prisma.uploadedDocument.updateMany({
      data: { processedAt: new Date(), processingStatus: UploadedDocumentProcessingStatus.READY },
      where: { resourceFiles: { some: { resourceId: resource.id } } },
    });
    return;
  }

  const review = await prepareResourceReview({
    checks,
    resourceId: resource.id,
    reviewId: options.reviewId,
    userId: resource.authorId,
  });
  const responses: Array<{ check: string; kind: "text" | "visual"; response: unknown; taskId?: string }> = [];

  for (const check of checks) {
    const hive = check.kind === "text" ? await submitHiveTextSync(check.value) : await submitHiveVisualSync(check.value);
    if (!hive.ok) {
      await failReview(review.id, hive.error ?? "Hive moderation failed.");
      return;
    }
    responses.push({ check: check.label, kind: check.kind, response: hive.response, taskId: hive.taskId });
  }

  const result = evaluateModerationSignals(responses);
  const saved = await finalizeReview({
    reviewId: review.id,
    response: { checks: responses },
    result,
    taskId: responses.map(({ taskId }) => taskId).filter(Boolean).join(",") || undefined,
  });

  if (result.shouldReject) {
    await prisma.resource.update({
      data: {
        rejectedReason: publicReason(result),
        status: ResourceStatus.REJECTED,
        visibility: resource.visibility,
      },
      where: { id: resource.id },
    });
    await prisma.resourceModerationEvent.create({
      data: {
        action: ModerationAction.REJECTED,
        metadata: moderationMetadata({ reviewId: saved.id, source: "hive", category: result.category, points: result.points }),
        note: publicReason(result),
        resourceId: resource.id,
      },
    });
    await applyViolation({ reviewId: saved.id, resourceId: resource.id, result, targetLabel: "post", userId: resource.authorId });
    return;
  }

  await prisma.resource.update({ where: { id: resource.id }, data: { publishedAt: new Date(), status: ResourceStatus.APPROVED } });
  await prisma.uploadedDocument.updateMany({
    data: { processedAt: new Date(), processingStatus: UploadedDocumentProcessingStatus.READY },
    where: { resourceFiles: { some: { resourceId: resource.id } } },
  });
  await prisma.resourceModerationEvent.create({
    data: {
      action: ModerationAction.APPROVED,
      metadata: moderationMetadata({ reviewId: saved.id, source: "hive" }),
      note: "Approved by automated moderation.",
      resourceId: resource.id,
    },
  });
}

export async function moderateProfileImageCandidate({ documentId, userId }: { documentId: string; userId: string }) {
  const document = await prisma.uploadedDocument.findFirst({
    where: { id: documentId, ownerId: userId, purpose: UploadedDocumentPurpose.PROFILE_IMAGE },
  });

  if (!document?.url) return { approved: false, reason: "Profile image was not found." };

  if (document.processingStatus === UploadedDocumentProcessingStatus.READY) {
    return { approved: true, url: document.url };
  }

  if (document.deletedAt || document.processingStatus === UploadedDocumentProcessingStatus.FAILED) {
    return { approved: false, reason: document.processingError ?? "This profile photo was not approved." };
  }

  const existingReview = await prisma.contentModerationReview.findFirst({
    orderBy: { createdAt: "desc" },
    where: { targetId: document.id, targetType: ContentModerationTargetType.UPLOADED_DOCUMENT },
  });
  const review = existingReview
    ? await prisma.contentModerationReview.update({
        where: { id: existingReview.id },
        data: {
          decision: null,
          metadata: moderationMetadata({ check: "profile_image" }),
          points: 0,
          policyCategory: null,
          providerResponseId: null,
          providerTaskId: null,
          reason: null,
          reviewedAt: null,
          score: null,
          status: ContentModerationStatus.PENDING,
          submittedAt: new Date(),
        },
      })
    : await createReview({
        providerProjectId: "hive-v3",
        status: ContentModerationStatus.PENDING,
        submittedAt: new Date(),
        targetId: document.id,
        targetType: ContentModerationTargetType.UPLOADED_DOCUMENT,
        uploadedDocument: { connect: { id: document.id } },
        user: { connect: { id: userId } },
        metadata: moderationMetadata({ check: "profile_image" }),
      });

  const hive = await submitHiveVisualSync(document.url);
  if (!hive.ok) {
    await failReview(review.id, hive.error ?? "Hive moderation failed.");
    return { approved: false, reason: hive.error ?? "Hive moderation failed." };
  }

  const result = evaluateModerationSignals(hive.response);
  const saved = await finalizeReview({ reviewId: review.id, response: hive.response, result, taskId: hive.taskId });

  if (result.shouldReject) {
    await prisma.uploadedDocument.update({
      data: {
        deletedAt: new Date(),
        processingError: publicReason(result),
        processingStatus: UploadedDocumentProcessingStatus.FAILED,
      },
      where: { id: document.id },
    });
    await applyViolation({ reviewId: saved.id, result, targetLabel: "profile photo", uploadedDocumentId: document.id, userId });
    return { approved: false, reason: publicReason(result) };
  }

  await prisma.uploadedDocument.update({
    data: { processedAt: new Date(), processingStatus: UploadedDocumentProcessingStatus.READY },
    where: { id: document.id },
  });
  await prisma.user.update({ where: { id: userId }, data: { imageUrl: document.url } });
  return { approved: true, url: document.url };
}

export async function finalizeHiveCallback(payload: unknown) {
  const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const metadata = typeof record.metadata === "string" ? JSON.parse(record.metadata) as { reviewId?: string } : record.metadata as { reviewId?: string } | undefined;
  const reviewId = metadata?.reviewId;
  if (!reviewId) throw new Error("Hive callback metadata is missing reviewId.");

  const review = await prisma.contentModerationReview.findUnique({ where: { id: reviewId } });
  if (!review) throw new Error("Moderation review not found.");

  const result = evaluateModerationSignals(payload);
  await finalizeReview({ reviewId, response: payload, result, taskId: typeof record.id === "string" ? record.id : undefined });
}

