import { notFound } from "next/navigation";

import { StudentAssignmentAnalyzerHistoryDetail } from "../../../../_components/tools/assignment-analyzer/student-assignment-analyzer-history-detail";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentAssignmentHistoryItem } from "@/lib/student-assignment-history";

export default async function AssignmentAnalyzerHistoryDetailPage({
  params,
}: {
  params: Promise<{ analysisId: string }>;
}) {
  const { analysisId } = await params;
  const user = await requireStudentUser();
  const analysis = await getStudentAssignmentHistoryItem({
    analysisId,
    userId: user.id,
  });

  if (!analysis) {
    notFound();
  }

  return <StudentAssignmentAnalyzerHistoryDetail analysis={analysis} />;
}
