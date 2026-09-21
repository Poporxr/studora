import { notFound } from "next/navigation";
import { getStudentCourseResources } from "../../../_components/student-course-detail-data";
import { StudentCourseResourcesClient } from "../../../_components/student-course-resources-client";
export const dynamic = "force-dynamic";
export default async function CourseResourcesPage({ params, searchParams }: { params: Promise<{ courseCode: string }>; searchParams: Promise<{ q?: string; type?: string; page?: string }> }) {
 const [{ courseCode }, query] = await Promise.all([params, searchParams]);
 const data = await getStudentCourseResources(courseCode, query);
 if (!data) notFound();
 return <StudentCourseResourcesClient key={`${data.search}-${data.activeType}-${data.page}`} data={data} />;
}
