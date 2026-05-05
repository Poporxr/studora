import { notFound } from "next/navigation";

import { StudentCourseResourcesClient } from "../../../_components/student-course-resources-client";
import { getStudentCourseResourcesPageData } from "../../../_components/student-course-resources-page-data";

export const revalidate = 300;

export default async function CourseResourcesPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const course = await getStudentCourseResourcesPageData(courseCode);

  if (!course) {
    notFound();
  }

  return (
    <StudentCourseResourcesClient
      courseCode={course.code}
      courseTitle={course.title}
      resources={course.resources}
    />
  );
}
