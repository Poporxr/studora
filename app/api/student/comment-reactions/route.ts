import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import type { Id } from "@/convex/_generated/dataModel";
import { api } from "@/convex/_generated/api";
import { requireStudentUser } from "@/lib/auth/current-user";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { getAccessibleStudentResource } from "@/lib/student-resource-access";

export async function POST(request: Request) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({ key: `student-comment-reactions:${user.id}`, limit: 60, windowSeconds: 60, message: "Too many reactions. Try again shortly." });
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  if (typeof body?.commentId !== "string" || !/^[a-z0-9]{20,40}$/.test(body.commentId) || typeof body?.resourceId !== "string" || typeof body?.liked !== "boolean") {
    return NextResponse.json({ error: "A comment, post, and reaction are required." }, { status: 400 });
  }
  const resource = await getAccessibleStudentResource(body.resourceId, user);
  if (!resource) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  const url = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  if (!url) return NextResponse.json({ error: "Reactions are unavailable." }, { status: 503 });
  try {
    const convex = new ConvexHttpClient(url);
    const commentId = body.commentId as Id<"comments">;
    const comment = await convex.query(api.comments.getById, { commentId });
    if (!comment || comment.resourceId !== resource.id || comment.status !== "visible") {
      return NextResponse.json({ error: "Comment not found." }, { status: 404 });
    }
    const result = await convex.mutation(api.commentReactions.toggleLike, {
      commentId, resourceId: resource.id, userId: user.id, liked: body.liked,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not update this reaction." }, { status: 503 });
  }
}
