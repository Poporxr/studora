import { redirect } from "next/navigation";

export default async function CourseResourceDetailPage({
  params,
}: {
  params: Promise<{ courseCode: string; resourceId: string }>;
}) {
  const { resourceId } = await params;

  redirect(`/student/resource/${resourceId}`);
}
