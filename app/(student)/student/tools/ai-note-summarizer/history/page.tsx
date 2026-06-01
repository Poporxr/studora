import { StudentAiSummarizerHistoryClient } from "../../../_components/tools/ai-note-summarizer/student-ai-summarizer-history-client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentAiSummaryHistory } from "@/lib/student-ai-summary-history";

export default async function AiSummarizerHistoryPage() {
  const user = await requireStudentUser();
  const history = await getStudentAiSummaryHistory(user.id);

  return <StudentAiSummarizerHistoryClient history={history} />;
}
