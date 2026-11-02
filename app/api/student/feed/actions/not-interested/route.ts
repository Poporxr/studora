import { NextResponse } from "next/server";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { invalidateCacheScopes, rateLimit } from "@/lib/redis";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limit = await rateLimit({ key: `studora:feed-hide:${user.id}`, limit: 40, windowSeconds: 60 });
  if (!limit.allowed) return NextResponse.json({ error: "Please try again shortly." }, { status: 429 });
  const body = await request.json().catch(() => null);
  if (typeof body?.resourceId !== "string") return NextResponse.json({ error: "Post id is required." }, { status: 400 });
  const resource = await getAccessibleStudentResource(body.resourceId, user);
  if (!resource) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  await prisma.resourceNotInterested.upsert({
    where: { userId_resourceId: { userId: user.id, resourceId: resource.id } },
    create: { userId: user.id, resourceId: resource.id },
    update: {},
  });
  await invalidateCacheScopes(["student-home"]);
  return NextResponse.json({ ok: true });
}
