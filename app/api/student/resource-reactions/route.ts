import { ConvexHttpClient } from "convex/browser";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { api } from "@/convex/_generated/api";
import { requireStudentUser } from "@/lib/auth/current-user";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";
import {
  formatActorName,
  notifyResourceUploader,
} from "@/lib/student-resource-notifications";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

async function setResourceLike({
  clerkUserId,
  convex,
  desiredLiked,
  resourceId,
  universityId,
  userId,
}: {
  clerkUserId?: string;
  convex: ConvexHttpClient;
  desiredLiked?: boolean;
  resourceId: string;
  universityId: string;
  userId: string;
}) {
  if (typeof desiredLiked === "boolean") {
    const summary = await convex.query(api.resourceReactions.getSummary, {
      resourceId,
      userId,
    });

    if (summary.viewerLiked === desiredLiked) {
      return {
        count: summary.count,
        liked: summary.viewerLiked,
      };
    }
  }

  return convex.mutation(api.resourceReactions.toggleLike, {
    clerkUserId,
    resourceId,
    universityId,
    userId,
  });
}

async function revalidateReactionSurfaces() {
  revalidateTag("student-resources", "max");
  revalidateTag("student-courses", "max");
  await invalidateCacheScopes([
    "student-home",
    "student-post",
    "student-resource",
    "student-search",
  ]);
}

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({
    key: `studora:ratelimit:resource-reactions:${user.id}`,
    limit: 60,
    windowSeconds: 60,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reactions. Try again shortly." },
      {
        headers: { "Retry-After": String(limit.resetSeconds) },
        status: 429,
      },
    );
  }

  const payload = (await request.json().catch(() => null)) as {
    liked?: unknown;
    resourceId?: unknown;
  } | null;
  const resourceId =
    typeof payload?.resourceId === "string" ? payload.resourceId.trim() : "";
  const desiredLiked =
    typeof payload?.liked === "boolean" ? payload.liked : undefined;

  if (!resourceId) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  const resource = await getAccessibleStudentResource(resourceId, user);

  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const convex = getConvexClient();

  if (!convex) {
    return NextResponse.json(
      { error: "Reaction service is not configured." },
      { status: 503 },
    );
  }

  const result = await setResourceLike({
    clerkUserId: user.clerkId,
    convex,
    desiredLiked,
    resourceId: resource.id,
    universityId: user.studentProfile?.universityId ?? resource.universityId,
    userId: user.id,
  });

  await prisma.resource.update({
    data: {
      reactionCount: result.count,
    },
    where: { id: resource.id },
  });

  if (result.liked) {
    const actorName = formatActorName(user);

    await notifyResourceUploader({
      actor: user,
      body: `${actorName} liked ${resource.title}.`,
      event: "like",
      resource,
      title: `${actorName} liked your resource`,
    });
  }

  await revalidateReactionSurfaces();

  return NextResponse.json({
    count: result.count,
    liked: result.liked,
    ok: true,
  });
}
