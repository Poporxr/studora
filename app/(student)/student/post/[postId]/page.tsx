import { StudentPostPage } from "../../_components/student-post-page";

export const dynamic = "force-dynamic";

export default async function StudentSinglePostPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;

  return <StudentPostPage postId={postId} />;
}
