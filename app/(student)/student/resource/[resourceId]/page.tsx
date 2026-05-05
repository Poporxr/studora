import { notFound } from "next/navigation";

import { StudentResourceDetailPage } from "../../_components/student-resource-detail-page";
import { getStudentResourceDetail } from "../../_components/student-resource-detail-data";

export const revalidate = 300;

export default async function StudentResourcePage({
  params,
}: {
  params: Promise<{ resourceId: string }>;
}) {
  const { resourceId } = await params;
  const resource = await getStudentResourceDetail(resourceId);

  if (!resource) {
    notFound();
  }

  return <StudentResourceDetailPage resource={resource} />;
}
