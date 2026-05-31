import { StudentQuizSavedClient } from "../../../_components/tools/quiz-generator/student-quiz-saved-client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentQuizHistorySessions } from "@/lib/student-quiz-history";

export default async function QuizGeneratorSavedPage() {
  const user = await requireStudentUser();
  const sessions = await getStudentQuizHistorySessions(user.id);

  return <StudentQuizSavedClient sessions={sessions} />;
}
