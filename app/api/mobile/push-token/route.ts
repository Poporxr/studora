import { NextResponse } from "next/server";
import { z } from "zod";

import { requireMobileActiveUser } from "@/lib/mobile-auth";
import {
  disableMobilePushToken,
  registerMobilePushToken,
} from "@/lib/mobile-push-notifications";
import prisma from "@/lib/prisma";

const pushTokenSchema = z.object({
  appVersion: z.string().trim().max(40).optional(),
  buildVersion: z.string().trim().max(40).optional(),
  deviceId: z.string().trim().max(120).optional(),
  platform: z.string().trim().max(20).optional(),
  projectId: z.string().trim().max(80).optional(),
  token: z.string().trim().min(20).max(320),
});

async function getMobileUser(request: Request) {
  const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);

  if (errorResponse) {
    return { errorResponse, user: null };
  }

  const user = await prisma.user.findFirst({
    where: { clerkId: clerkId! },
    select: { id: true },
  });

  if (!user) {
    return {
      errorResponse: NextResponse.json({ error: "User not found" }, { status: 404 }),
      user: null,
    };
  }

  return { errorResponse: null, user };
}

export async function POST(request: Request) {
  try {
    const { errorResponse, user } = await getMobileUser(request);

    if (errorResponse) return errorResponse;

    const parsed = pushTokenSchema.safeParse(await request.json().catch(() => null));

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid push token." },
        { status: 400 },
      );
    }

    await registerMobilePushToken({
      ...parsed.data,
      userId: user!.id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[mobile-push-token-post]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { errorResponse, user } = await getMobileUser(request);

    if (errorResponse) return errorResponse;

    const parsed = pushTokenSchema.pick({ token: true }).safeParse(
      await request.json().catch(() => null),
    );

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid push token." }, { status: 400 });
    }

    await disableMobilePushToken(user!.id, parsed.data.token);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[mobile-push-token-delete]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
