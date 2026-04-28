import { notFound } from "next/navigation";

import { StudentAiSummarizerHistoryDetail } from "../../../../_components/tools/ai-note-summarizer/student-ai-summarizer-history-detail";
import { getStudentAiSummaryHistoryItem } from "../../../../_components/tools/ai-note-summarizer/student-ai-summarizer-history-data";

export default async function AiSummarizerHistoryDetailPage({
  params,
}: {
  params: Promise<{ historyId: string }>;
}) {
  const { historyId } = await params;
  const item = getStudentAiSummaryHistoryItem(historyId);

  if (!item) {
    notFound();
  }

  return <StudentAiSummarizerHistoryDetail item={item} />;
}
