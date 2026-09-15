import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { buildAccessibleResourceWhere, getStudentCourseIds } from "@/lib/student-resource-access";

/**
 * Mobile equivalent of the website's `/api/student/resource-view` — records
 * a resource preview as a view (once per user, mirroring `ResourceView`'s
 * dedup there) and bumps `Resource.viewCount`. Called from the shared
 * resource-viewer screen, so it covers every entry point that opens a
 * preview (course resource cards, search results) with one route.
 */
export async function POST(
  request: Request,
  props: { params: Promise<{ resourceId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-resource-view:${clerkId}`,
      limit: 120,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { id: true } } },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const resourceId = params.resourceId;
    const resource = await prisma.resource.findFirst({ where: buildAccessibleResourceWhere(resourceId, await getStudentCourseIds(user)), select: { id: true } });
    if (!resource) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    const existingView = await prisma.resourceView.findFirst({
      where: { resourceId, userId: user.id },
      select: { id: true },
    });

    if (existingView) {
      return NextResponse.json({ counted: false });
    }

    await prisma.$transaction([
      prisma.resourceView.create({
        data: {
          userId: user.id,
          resourceId,
          userAgent: request.headers.get("user-agent"),
        },
      }),
      prisma.resource.update({
        where: { id: resourceId },
        data: { viewCount: { increment: 1 } },
      }),
    ]);


    return NextResponse.json({ counted: true });
  } catch (error: unknown) {
    console.error("[mobile-resource-view]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
