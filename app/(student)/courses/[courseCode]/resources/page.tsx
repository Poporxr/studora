import { redirect } from "next/navigation";

export default async function CourseResourcesPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;

  redirect(`/courses/${courseCode}`);
}
