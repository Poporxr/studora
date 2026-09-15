"use server";

import { revalidatePath } from "next/cache";
import { ConvexHttpClient } from "convex/browser";
import type { Id } from "@/convex/_generated/dataModel";

import { AuditAction, ModerationAction, PostKind, ResourceStatus, UpdateType } from "@/app/generated/prisma/client";
import { api } from "@/convex/_generated/api";
import { requireAdminUser } from "@/lib/auth/current-user";
import { moderationMetadata } from "@/lib/moderation/policy";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";
import { createStudentNotification } from "@/lib/student-notification-delivery";

export type AdminCommentActionResult = { message: string; ok: boolean };

function getConvexClient() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return url ? new ConvexHttpClient(url) : null;
}

export async function moderateAdminComment(formData: FormData): Promise<AdminCommentActionResult> {
  const admin = await requireAdminUser();
  const action = String(formData.get("action") ?? "").toUpperCase();
  const commentId = String(formData.get("commentId") ?? "").trim();
  const resourceId = String(formData.get("resourceId") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const status = action === "DELETE" ? "deleted" : action === "FLAG" ? "flagged" : action === "REMOVE" ? "hidden" : null;

  if (!commentId || !resourceId || !status) return { message: "Invalid comment action.", ok: false };
  if (note.length < 8) return { message: "Add a clear reason before moderating this comment.", ok: false };

  const convex = getConvexClient();
  if (!convex) return { message: "Convex is not configured for comment moderation.", ok: false };

  const comment = await convex.query(api.comments.getById, { commentId: commentId as Id<"comments"> });
  if (!comment || comment.resourceId !== resourceId) return { message: "Comment not found.", ok: false };

  const [resource, author] = await Promise.all([
    prisma.resource.findUnique({ where: { id: resourceId }, select: { commentCount: true, id: true, kind: true, title: true } }),
    prisma.user.findUnique({ where: { id: comment.authorUserId }, select: { id: true } }),
  ]);
  if (!resource) return { message: "The attached content no longer exists.", ok: false };

  await convex.mutation(api.comments.updateStatus, { commentId: commentId as Id<"comments">, status });

  await prisma.$transaction(async (tx) => {
    if (comment.status === "visible") {
      await tx.resource.update({ where: { id: resource.id }, data: { commentCount: Math.max(0, resource.commentCount - 1) } });
    }
    await tx.auditLog.create({
      data: {
        action: action === "DELETE" ? AuditAction.DELETE : AuditAction.UPDATE,
        actorId: admin.id,
        after: { note, status },
        before: { status: comment.status },
        entityId: commentId,
        entityType: "ConvexComment",
      },
    });
  });

  if (author) {
    await createStudentNotification({
      actionUrl: "/student/settings/community-guidelines",
      body: `Your comment on "${resource.title}" was ${status === "flagged" ? "flagged and hidden" : "removed"}. Reason: ${note}`,
      metadata: moderationMetadata({ action, commentId, resourceId }),
      title: status === "flagged" ? "Your comment was flagged" : "Your comment was removed",
      type: UpdateType.SYSTEM,
      userId: author.id,
    });
  }

  await invalidateCacheScopes(["student-home", "student-post", "student-resource"]);
  revalidatePath(`/admin/posts/${resourceId}`);
  revalidatePath(`/admin/resources/${resourceId}`);
  return { message: `${status === "flagged" ? "Comment flagged" : "Comment removed"}; the user was notified.`, ok: true };
}

export async function moderateAdminPost(formData: FormData): Promise<AdminCommentActionResult> {
  const admin = await requireAdminUser();
  const action = String(formData.get("action") ?? "").toUpperCase();
  const resourceId = String(formData.get("resourceId") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  if (!resourceId || !["DELETE", "FLAG", "REMOVE"].includes(action)) return { message: "Invalid post action.", ok: false };
  if (note.length < 8) return { message: "Add a clear reason before moderating this post.", ok: false };

  const resource = await prisma.resource.findFirst({
    where: { id: resourceId, kind: { in: [PostKind.TEXT, PostKind.POLL, PostKind.QUIZ] } },
    select: { authorId: true, deletedAt: true, id: true, status: true, title: true },
  });
  if (!resource) return { message: "Post not found.", ok: false };

  const now = new Date();
  const nextStatus = action === "FLAG" ? ResourceStatus.PENDING_REVIEW : ResourceStatus.REJECTED;
  await prisma.$transaction(async (tx) => {
    await tx.resource.update({
      where: { id: resource.id },
      data: {
        deletedAt: action === "DELETE" ? now : resource.deletedAt,
        publishedAt: null,
        rejectedReason: note,
        status: nextStatus,
      },
    });
    await tx.resourceModerationEvent.create({
      data: {
        action: action === "FLAG" ? ModerationAction.CHANGES_REQUESTED : ModerationAction.REJECTED,
        actorId: admin.id,
        metadata: moderationMetadata({ action, source: "admin-post-detail" }),
        note,
        resourceId: resource.id,
      },
    });
    await tx.auditLog.create({
      data: {
        action: action === "DELETE" ? AuditAction.DELETE : AuditAction.UPDATE,
        actorId: admin.id,
        after: { action, note, status: nextStatus },
        before: { deletedAt: resource.deletedAt, status: resource.status },
        entityId: resource.id,
        entityType: "ResourcePost",
      },
    });
  });

  if (resource.authorId) {
    await createStudentNotification({
      actionUrl: "/student/settings/community-guidelines",
      body: `Your post "${resource.title}" was ${action === "FLAG" ? "flagged for review and hidden" : "removed"}. Reason: ${note}`,
      metadata: moderationMetadata({ action, resourceId }),
      title: action === "FLAG" ? "Your post is under review" : "Your post was removed",
      type: UpdateType.SYSTEM,
      userId: resource.authorId,
    });
  }

  await invalidateCacheScopes(["student-home", "student-search", "mobile-search", "student-post"]);
  revalidatePath("/admin/posts");
  revalidatePath(`/admin/posts/${resource.id}`);
  return { message: `${action === "FLAG" ? "Post flagged" : "Post removed"}; the user was notified.`, ok: true };
}
