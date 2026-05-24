import { NextResponse } from "next/server";

import { getStudentPost } from "@/app/(student)/student/_components/student-post-data";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { requireStudentUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const user = await requireStudentUser();
  const limited = await checkApiRateLimit({
    key: `studora:ratelimit:student-post:${user.id}`,
    limit: 180,
    message: "Too many post requests. Try again shortly.",
    windowSeconds: 60,
  });

  if (limited) return limited;

  const { postId } = await params;
  const post = await getStudentPost(postId, { includeComments: false });

  if (!post) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  return NextResponse.json(
    { post },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
