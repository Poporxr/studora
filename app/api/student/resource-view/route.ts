import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  getAccessibleStudentResource,
  getRequestIpAddress,
} from "@/lib/student-resource-access";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const body = (await request.json().catch(() => null)) as {
    resourceId?: unknown;
  } | null;
  const resourceId =
    typeof body?.resourceId === "string" ? body.resourceId.trim() : "";

  if (!resourceId) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const existingView = await prisma.resourceView.findFirst({
    where: {
      resourceId: resource.id,
      userId: user.id,
    },
    select: { id: true },
  });

  if (existingView) {
    return NextResponse.json({ ok: true, counted: false });
  }

  await prisma.$transaction([
    prisma.resourceView.create({
      data: {
        userId: user.id,
        resourceId: resource.id,
        ipAddress: getRequestIpAddress(request),
        userAgent: request.headers.get("user-agent"),
      },
    }),
    prisma.resource.update({
      where: { id: resource.id },
      data: {
        viewCount: { increment: 1 },
      },
    }),
  ]);

  revalidateTag("student-resources", "max");
  revalidateTag("student-courses", "max");

  return NextResponse.json({ ok: true, counted: true });
}
