import { notFound } from "next/navigation";

import { getCourseDetailByCode } from "../../../_components/student-course-data";
import { StudentCourseResourcesClient } from "../../../_components/student-course-resources-client";

export default async function CourseResourcesPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const course = getCourseDetailByCode(courseCode);

  if (!course) {
    notFound();
  }

  return (
    <StudentCourseResourcesClient
      courseCode={course.code}
      courseTitle={course.title}
    />
  );
}
