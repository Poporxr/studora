"use server";

import { revalidatePath } from "next/cache";

import {
  AuditAction,
  StudentStatus,
  UpdateType,
  UserStatus,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

type AdminUserActionResult = {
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

async function updateUserStatus(
  userId: string,
  nextStatus: UserStatus,
): Promise<AdminUserActionResult> {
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

  const userName = formatUserName(targetUser);
  const notificationCopy =
    nextStatus === UserStatus.ACTIVE
      ? {
          body: "Your Studora account access has been restored by an admin.",
          title: "Account restored",
        }
      : nextStatus === UserStatus.SUSPENDED
        ? {
            body: "Your Studora account access has been suspended by an admin.",
            title: "Account suspended",
          }
        : {
            body: "Your Studora account has been deactivated by an admin.",
            title: "Account deactivated",
          };
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: targetUser.id },
      data: { status: nextStatus },
    });

    await tx.notification.create({
      data: {
        actionUrl: "/student/updates",
        body: notificationCopy.body,
        metadata: {
          previousStatus: targetUser.status,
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
        after: { status: nextStatus },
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

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${targetUser.id}`);

  return {
    message:
      nextStatus === UserStatus.ACTIVE
        ? `${userName} has been restored.`
        : nextStatus === UserStatus.SUSPENDED
          ? `${userName} has been suspended.`
          : `${userName} has been deactivated.`,
  };
}

export async function suspendAdminUser(userId: string) {
  return updateUserStatus(userId, UserStatus.SUSPENDED);
}

export async function reactivateAdminUser(userId: string) {
  return updateUserStatus(userId, UserStatus.ACTIVE);
}

export async function deactivateAdminUser(userId: string) {
  return updateUserStatus(userId, UserStatus.DEACTIVATED);
}
