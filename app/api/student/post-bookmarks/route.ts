import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function revalidatePostBookmarkSurfaces() {
  revalidateTag("student-post-bookmarks", "max");
  await invalidateCacheScopes(["student-home", "student-post"]);
}

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:post-bookmarks:${user.id}`,
    limit: 60,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many bookmark updates. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const payload = (await request.json().catch(() => null)) as {
    bookmarked?: unknown;
    resourceId?: unknown;
  } | null;
  const resourceId =
    typeof payload?.resourceId === "string" ? payload.resourceId.trim() : "";
  const desiredBookmarked =
    typeof payload?.bookmarked === "boolean" ? payload.bookmarked : undefined;

  if (!resourceId) {
    return NextResponse.json({ error: "Post id is required." }, { status: 400 });
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const postBookmarkDelegate = (
    prisma as typeof prisma & {
      postBookmark?: typeof prisma.postBookmark;
    }
  ).postBookmark;

  if (!postBookmarkDelegate) {
    return NextResponse.json(
      { error: "Post bookmarks are not available on this server instance." },
      { status: 503 },
    );
  }

  const existingBookmark = await postBookmarkDelegate.findUnique({
    where: {
      userId_resourceId: {
        resourceId: resource.id,
        userId: user.id,
      },
    },
    select: { id: true },
  });
  const shouldBookmark = desiredBookmarked ?? !existingBookmark;

  if (shouldBookmark && !existingBookmark) {
    await postBookmarkDelegate.create({
      data: {
        resourceId: resource.id,
        userId: user.id,
      },
    });
  }

  if (!shouldBookmark && existingBookmark) {
    await postBookmarkDelegate.delete({
      where: { id: existingBookmark.id },
    });
  }

  await revalidatePostBookmarkSurfaces();

  return NextResponse.json({
    bookmarked: shouldBookmark,
    ok: true,
    resourceId: resource.id,
  });
}
