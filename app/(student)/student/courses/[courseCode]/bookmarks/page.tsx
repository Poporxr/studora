import { redirect } from "next/navigation";

export default async function CourseBookmarksPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;

  redirect(`/student/courses/${courseCode}`);
}
