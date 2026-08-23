"use server";

import { revalidatePath } from "next/cache";

import {
  AccountAppealStatus,
  StudentStatus,
  UpdateType,
  UserStatus,
} from "@/app/generated/prisma/client";
import { requireAdminUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { createStudentNotification } from "@/lib/student-notification-delivery";

function normalizeStatus(value: FormDataEntryValue | null) {
  const status = typeof value === "string" ? value.toUpperCase() : "";

  return status && status in AccountAppealStatus
    ? status as AccountAppealStatus
    : null;
}

export async function updateAccountAppeal(formData: FormData) {
  const admin = await requireAdminUser();
  const appealId = String(formData.get("appealId") ?? "");
  const status = normalizeStatus(formData.get("status"));
  const note = String(formData.get("note") ?? "").trim();

  if (!appealId || !status) {
    throw new Error("Invalid appeal update.");
  }

  if (
    (status === AccountAppealStatus.ACCEPTED ||
      status === AccountAppealStatus.REJECTED) &&
    note.length < 8
  ) {
    throw new Error("Add a clear review note before closing the appeal.");
  }

  const appeal = await prisma.accountAppeal.findUnique({
    where: { id: appealId },
    select: {
      id: true,
      status: true,
      user: {
        select: {
          email: true,
          firstName: true,
          id: true,
          lastName: true,
          status: true,
          studentProfile: { select: { id: true } },
        },
      },
    },
  });

  if (!appeal) {
    throw new Error("Appeal not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.accountAppeal.update({
      where: { id: appeal.id },
      data: {
        resolutionNote:
          status === AccountAppealStatus.ACCEPTED ||
          status === AccountAppealStatus.REJECTED
            ? note
            : null,
        reviewedAt:
          status === AccountAppealStatus.ACCEPTED ||
          status === AccountAppealStatus.REJECTED
            ? new Date()
            : null,
        reviewedById:
          status === AccountAppealStatus.OPEN ? null : admin.id,
        status,
      },
    });

    if (status === AccountAppealStatus.ACCEPTED) {
      await tx.user.update({
        where: { id: appeal.user.id },
        data: { status: UserStatus.ACTIVE },
      });

      if (appeal.user.studentProfile) {
        await tx.studentProfile.update({
          where: { userId: appeal.user.id },
          data: { status: StudentStatus.ACTIVE },
        });
      }
    }
  });

  if (status === AccountAppealStatus.REVIEWING) {
    await createStudentNotification({
      body: "Your suspension appeal is now under review.",
      metadata: { appealId: appeal.id, status },
      title: "Appeal under review",
      type: UpdateType.SYSTEM,
      userId: appeal.user.id,
    });
  }

  if (status === AccountAppealStatus.ACCEPTED) {
    await createStudentNotification({
      body: `Your suspension appeal was accepted. ${note}`,
      metadata: { appealId: appeal.id, status },
      title: "Account restored",
      type: UpdateType.SYSTEM,
      userId: appeal.user.id,
    });
  }

  if (status === AccountAppealStatus.REJECTED) {
    await createStudentNotification({
      body: `Your suspension appeal was reviewed and closed. ${note}`,
      metadata: { appealId: appeal.id, status },
      title: "Appeal closed",
      type: UpdateType.SYSTEM,
      userId: appeal.user.id,
    });
  }

  revalidatePath("/admin/account-appeals");
  revalidatePath(`/admin/account-appeals/${appeal.id}`);
  revalidatePath(`/admin/users/${appeal.user.id}`);
}
