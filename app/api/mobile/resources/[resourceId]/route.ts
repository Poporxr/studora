import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { hydrateMobileResources, mobileResourceInclude } from "@/lib/mobile-home-feed";
import { buildAccessibleResourceWhere, getStudentCourseIds } from "@/lib/student-resource-access";

/**
 * Single hydrated resource, same shape as a feed item. Exists so the client
 * can resolve a resource it has no cached copy of — e.g. a post link pasted
 * or shared into a chat message, opened cold.
 */
export async function GET(
  request: Request,
  props: { params: Promise<{ resourceId: string }> }
) {
  try {
    const params = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { id: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const resource = await prisma.resource.findFirst({
      where: buildAccessibleResourceWhere(params.resourceId, await getStudentCourseIds(user)),
      include: mobileResourceInclude,
    });

    if (!resource) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }

    const [item] = await hydrateMobileResources([resource], user.id);

    return NextResponse.json({ resource: item }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error: unknown) {
    console.error("[mobile-resource-get]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
