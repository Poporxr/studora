import { NextResponse } from "next/server";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:student-feed-share:${user.id}`,
    limit: 40,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many shares. Try again shortly." },
      { headers: { "Retry-After": String(limit.resetSeconds) }, status: 429 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    resourceId?: unknown;
  } | null;
  const resourceId = typeof body?.resourceId === "string" ? body.resourceId.trim() : "";

  if (!resourceId) {
    return NextResponse.json({ error: "Post id is required." }, { status: 400 });
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const updated = await prisma.resource.update({
    data: { repostCount: { increment: 1 } },
    select: { repostCount: true },
    where: { id: resource.id },
  });

  await invalidateCacheScopes(["student-home", "student-post"]);

  return NextResponse.json({ ok: true, reposts: updated.repostCount });
}
