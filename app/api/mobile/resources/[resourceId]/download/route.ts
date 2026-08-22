import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";

export async function POST(
  request: Request,
  props: { params: Promise<{ resourceId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const resourceId = params.resourceId;

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId }
    });

    if (!resource) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    // Wrap in a transaction to safely increment and create log
    await prisma.$transaction([
      prisma.resourceDownload.create({
        data: {
          userId: user.id,
          resourceId: resourceId,
        }
      }),
      prisma.resource.update({
        where: { id: resourceId },
        data: { downloadCount: { increment: 1 } }
      })
    ]);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[mobile-resource-download]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
