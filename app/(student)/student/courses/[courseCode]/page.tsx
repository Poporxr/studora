import { notFound } from "next/navigation";

import { getStudentCourseDetail } from "../../_components/student-course-detail-data";
import { StudentCourseDetailPage } from "../../_components/student-course-detail";

export const dynamic = "force-dynamic";

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const course = await getStudentCourseDetail(courseCode);

  if (!course) {
    notFound();
  }

  return <StudentCourseDetailPage course={course} courseCode={courseCode} />;
}
