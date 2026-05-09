import { notFound } from "next/navigation";

import { StudentPostPage } from "../../_components/student-post-page";
import { getStudentPost } from "../../_components/student-post-data";

export const dynamic = "force-dynamic";

export default async function StudentSinglePostPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;
  const post = await getStudentPost(postId);

  if (!post) {
    notFound();
  }

  return <StudentPostPage post={post} />;
}
