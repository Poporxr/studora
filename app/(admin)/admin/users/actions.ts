"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import {
  AuditAction,
  Prisma,
  StudentStatus,
  UpdateType,
  UserStatus,
  VerificationStatus,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import { sendAccountModerationEmail } from "@/lib/email/send-account-moderation-email";
import { sendStudentVerificationApprovedEmail } from "@/lib/email/send-student-verification-email";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes } from "@/lib/redis";
import { getApprovedVerificationIdsForUser } from "@/lib/user-verifications";

type AdminUserActionResult = {
  message: string;
};

const communityGuidelinesPath = "/community-guidelines";

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
}

async function updateUserStatus(
  userId: string,
  nextStatus: UserStatus,
  reason = "",
): Promise<AdminUserActionResult> {
  const trimmedReason = reason.trim();
  const admin = await requireAdminUser();
  const targetUser = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      email: true,
      firstName: true,
      id: true,
      lastName: true,
      status: true,
      studentProfile: { select: { id: true } },
      username: true,
    },
  });

  if (!targetUser) {
    throw new Error("User not found.");
  }

  if (targetUser.id === admin.id) {
    throw new Error("You cannot change your own account status.");
  }

  if (targetUser.status === nextStatus) {
    return {
      message: `${formatUserName(targetUser)} is already ${nextStatus.toLowerCase()}.`,
    };
  }

  if (
    (nextStatus === UserStatus.SUSPENDED ||
      nextStatus === UserStatus.DEACTIVATED) &&
    trimmedReason.length < 8
  ) {
    throw new Error("A clear guideline violation reason is required.");
  }

  const userName = formatUserName(targetUser);
  const notificationCopy =
    nextStatus === UserStatus.ACTIVE
      ? {
          body: "Your Studora account access has been restored by an admin.",
          title: "Account restored",
        }
      : nextStatus === UserStatus.SUSPENDED
        ? {
            body: `Your Studora account access has been suspended. Reason: ${trimmedReason}`,
            title: "Account suspended",
          }
        : {
            body: `Your Studora account has been deactivated. Reason: ${trimmedReason}`,
            title: "Account deactivated",
          };
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUser.id },
      data: { status: nextStatus },
    });

    await tx.notification.create({
      data: {
        actionUrl:
          nextStatus === UserStatus.ACTIVE
            ? "/student/updates"
            : communityGuidelinesPath,
        body: notificationCopy.body,
        metadata: {
          communityGuidelinesPath,
          previousStatus: targetUser.status,
          reason: trimmedReason || null,
          status: nextStatus,
          userId: targetUser.id,
        },
        title: notificationCopy.title,
        type: UpdateType.SYSTEM,
        userId: targetUser.id,
      },
    });

    await tx.auditLog.create({
      data: {
        action: AuditAction.UPDATE,
        actorId: admin.id,
        after: { reason: trimmedReason || null, status: nextStatus },
        before: { status: targetUser.status },
        entityId: targetUser.id,
        entityType: "User",
      },
    });

    if (targetUser.studentProfile && nextStatus !== UserStatus.DEACTIVATED) {
      await tx.studentProfile.update({
        where: { userId: targetUser.id },
        data: {
          status:
            nextStatus === UserStatus.SUSPENDED
              ? StudentStatus.SUSPENDED
              : StudentStatus.ACTIVE,
        },
      });
    }
  });

  let emailSent = true;
  if (
    nextStatus === UserStatus.SUSPENDED ||
    nextStatus === UserStatus.DEACTIVATED
  ) {
    try {
      await sendAccountModerationEmail({
        kind:
          nextStatus === UserStatus.SUSPENDED ? "suspended" : "deactivated",
        reason: trimmedReason,
        recipientEmail: targetUser.email,
        recipientName: userName,
      });
    } catch (error) {
      emailSent = false;
      console.error("Failed to send account moderation email:", error);
    }
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${targetUser.id}`);

  return {
    message:
      nextStatus === UserStatus.ACTIVE
        ? `${userName} has been restored.`
        : nextStatus === UserStatus.SUSPENDED
          ? emailSent
            ? `${userName} has been suspended. Email and in-app notification sent.`
            : `${userName} has been suspended. In-app notification sent, but email delivery failed.`
          : emailSent
            ? `${userName} has been deactivated. Email and in-app notification sent.`
            : `${userName} has been deactivated. In-app notification sent, but email delivery failed.`,
  };
}

export async function suspendAdminUser(userId: string, reason: string) {
  return updateUserStatus(userId, UserStatus.SUSPENDED, reason);
}

export async function reactivateAdminUser(userId: string) {
  return updateUserStatus(userId, UserStatus.ACTIVE);
}

export async function deactivateAdminUser(userId: string, reason: string) {
  return updateUserStatus(userId, UserStatus.DEACTIVATED, reason);
}

export async function verifyAdminStudent(userId: string) {
  const admin = await requireAdminUser();
  const targetUser = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      email: true,
      firstName: true,
      id: true,
      lastName: true,
      studentProfile: {
        select: {
          id: true,
          matricNumber: true,
          universityId: true,
        },
      },
      username: true,
    },
  });

  if (!targetUser) {
    throw new Error("User not found.");
  }

  if (!targetUser.studentProfile) {
    throw new Error("Only student accounts with a profile can be verified.");
  }

  const studentProfile = targetUser.studentProfile;
  const existingVerifications = await getApprovedVerificationIdsForUser(targetUser.id);

  if (existingVerifications.length > 0) {
    return {
      message: `${formatUserName(targetUser)} is already verified.`,
    };
  }

  const userName = formatUserName(targetUser);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw(
      Prisma.sql`
        INSERT INTO "Verification" (
          "id",
          "userId",
          "studentProfileId",
          "universityId",
          "reviewedById",
          "type",
          "status",
          "identifier",
          "evidence",
          "reviewerNote",
          "submittedAt",
          "reviewedAt",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          ${randomUUID()}::uuid,
          ${targetUser.id}::uuid,
          ${studentProfile.id}::uuid,
          ${studentProfile.universityId}::uuid,
          ${admin.id}::uuid,
          'STUDENT_ID'::"VerificationType",
          'APPROVED'::"VerificationStatus",
          ${studentProfile.matricNumber},
          ${JSON.stringify({ source: "admin_manual" })}::jsonb,
          ${"Student verified manually by an admin."},
          ${now},
          ${now},
          ${now},
          ${now}
        )
      `,
    );

    await tx.notification.create({
      data: {
        actionUrl: `/student/user-profile/${targetUser.id}`,
        body: "Your student profile has been verified by the Studora team.",
        metadata: {
          status: VerificationStatus.APPROVED,
          userId: targetUser.id,
        },
        title: "Student profile verified",
        type: UpdateType.SYSTEM,
        userId: targetUser.id,
      },
    });

    await tx.auditLog.create({
      data: {
        action: AuditAction.APPROVE,
        actorId: admin.id,
        after: { verificationStatus: VerificationStatus.APPROVED },
        before: { verificationStatus: null },
        entityId: targetUser.id,
        entityType: "Verification",
      },
    });
  });

  let emailSent = true;
  try {
    await sendStudentVerificationApprovedEmail({
      recipientEmail: targetUser.email,
      recipientName: userName,
    });
  } catch (error) {
    emailSent = false;
    console.error("Failed to send student verification email:", error);
  }

  await invalidateCacheScopes([
    "student-home",
    "student-post",
    "student-resource",
    "student-search",
  ]);
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${targetUser.id}`);
  revalidatePath(`/student/user-profile/${targetUser.id}`);

  return {
    message: emailSent
      ? `${userName} is now verified. Email and in-app notification sent.`
      : `${userName} is now verified. In-app notification sent, but email delivery failed.`,
  };
}

export async function revokeAdminStudentVerification(userId: string, reason: string) {
  const trimmedReason = reason.trim();
  const admin = await requireAdminUser();
  const targetUser = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      email: true,
      firstName: true,
      id: true,
      lastName: true,
      username: true,
    },
  });

  if (!targetUser) {
    throw new Error("User not found.");
  }

  const existingVerifications = await getApprovedVerificationIdsForUser(targetUser.id);

  if (existingVerifications.length === 0) {
    return {
      message: `${formatUserName(targetUser)} is not currently verified.`,
    };
  }

  if (trimmedReason.length < 8) {
    throw new Error("A clear guideline violation reason is required.");
  }

  const userName = formatUserName(targetUser);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw(
      Prisma.sql`
        UPDATE "Verification"
        SET
          "reviewedAt" = ${now},
          "reviewedById" = ${admin.id}::uuid,
          "reviewerNote" = ${`Student verification revoked by an admin. Reason: ${trimmedReason}`},
          "status" = 'CANCELED'::"VerificationStatus",
          "updatedAt" = ${now}
        WHERE "id" IN (${Prisma.join(
          existingVerifications.map((item) => item.id),
        )})
      `,
    );

    await tx.notification.create({
      data: {
        actionUrl: communityGuidelinesPath,
        body: `Your student profile verification has been removed. Reason: ${trimmedReason}`,
        metadata: {
          communityGuidelinesPath,
          reason: trimmedReason,
          status: VerificationStatus.CANCELED,
          userId: targetUser.id,
        },
        title: "Verification removed",
        type: UpdateType.SYSTEM,
        userId: targetUser.id,
      },
    });

    await tx.auditLog.create({
      data: {
        action: AuditAction.UPDATE,
        actorId: admin.id,
        after: {
          reason: trimmedReason,
          verificationStatus: VerificationStatus.CANCELED,
        },
        before: { verificationStatus: VerificationStatus.APPROVED },
        entityId: targetUser.id,
        entityType: "Verification",
      },
    });
  });

  let emailSent = true;
  try {
    await sendAccountModerationEmail({
      kind: "verification-revoked",
      reason: trimmedReason,
      recipientEmail: targetUser.email,
      recipientName: userName,
    });
  } catch (error) {
    emailSent = false;
    console.error("Failed to send verification revocation email:", error);
  }

  await invalidateCacheScopes([
    "student-home",
    "student-post",
    "student-resource",
    "student-search",
  ]);
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${targetUser.id}`);
  revalidatePath(`/student/user-profile/${targetUser.id}`);

  return {
    message: emailSent
      ? `${userName}'s verification has been removed. Email and in-app notification sent.`
      : `${userName}'s verification has been removed. In-app notification sent, but email delivery failed.`,
  };
}
