import { NextResponse } from "next/server";

import { getStudentPost } from "@/app/(student)/student/_components/student-post-data";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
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
