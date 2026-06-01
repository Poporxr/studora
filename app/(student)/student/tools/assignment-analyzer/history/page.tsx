import { StudentAssignmentAnalyzerHistoryClient } from "../../../_components/tools/assignment-analyzer/student-assignment-analyzer-history-client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentAssignmentHistory } from "@/lib/student-assignment-history";

export default async function AssignmentAnalyzerHistoryPage() {
  const user = await requireStudentUser();
  const history = await getStudentAssignmentHistory(user.id);

  return <StudentAssignmentAnalyzerHistoryClient history={history} />;
}
