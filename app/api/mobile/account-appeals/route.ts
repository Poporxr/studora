import { NextResponse } from "next/server";
import { z } from "zod";

import { AccountAppealStatus, UserStatus } from "@/app/generated/prisma/client";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

const appealSchema = z.object({
  message: z.string().trim().min(20).max(1000),
});

function getMetadataObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

async function getLatestSuspensionReason(userId: string) {
  const notification = await prisma.notification.findFirst({
    orderBy: { createdAt: "desc" },
    select: { body: true, metadata: true },
    where: {
      title: "Account suspended",
      type: "SYSTEM",
      userId,
    },
  });
  const metadata = getMetadataObject(notification?.metadata);

  if (typeof metadata.reason === "string" && metadata.reason.trim()) {
    return metadata.reason.trim();
  }

  return notification?.body?.replace(/^.*?Reason:\s*/i, "").trim() || null;
}

export async function POST(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const parsed = appealSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Write at least 20 characters so admins can review your appeal." },
        { status: 400 },
      );
    }

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId!, deletedAt: null },
      select: { id: true, status: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (user.status !== UserStatus.SUSPENDED) {
      return NextResponse.json(
        { error: "Appeals are only available for suspended accounts." },
        { status: 400 },
      );
    }

    const existingOpenAppeal = await prisma.accountAppeal.findFirst({
      where: {
        status: { in: [AccountAppealStatus.OPEN, AccountAppealStatus.REVIEWING] },
        userId: user.id,
      },
      select: { id: true },
    });

    if (existingOpenAppeal) {
      return NextResponse.json(
        { error: "You already have an appeal under review." },
        { status: 409 },
      );
    }

    const appeal = await prisma.accountAppeal.create({
      data: {
        message: parsed.data.message,
        reasonSnapshot: await getLatestSuspensionReason(user.id),
        userId: user.id,
      },
      select: { id: true },
    });

    return NextResponse.json({ appealId: appeal.id, success: true });
  } catch (error: unknown) {
    console.error("[mobile-account-appeal-create]", error);
    return NextResponse.json({ error: "Could not submit appeal." }, { status: 500 });
  }
}
