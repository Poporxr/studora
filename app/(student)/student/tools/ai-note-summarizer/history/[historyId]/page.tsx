import { notFound } from "next/navigation";

import { StudentAiSummarizerHistoryDetail } from "../../../../_components/tools/ai-note-summarizer/student-ai-summarizer-history-detail";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentAiSummaryHistoryItem } from "@/lib/student-ai-summary-history";

export default async function AiSummarizerHistoryDetailPage({
  params,
}: {
  params: Promise<{ historyId: string }>;
}) {
  const { historyId } = await params;
  const user = await requireStudentUser();
  const item = await getStudentAiSummaryHistoryItem({
    historyId,
    userId: user.id,
  });

  if (!item) {
    notFound();
  }

  return <StudentAiSummarizerHistoryDetail item={item} />;
}
