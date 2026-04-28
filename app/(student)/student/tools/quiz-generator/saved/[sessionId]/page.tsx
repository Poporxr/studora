import { notFound } from "next/navigation";

import { StudentQuizSavedDetail } from "../../../../_components/tools/quiz-generator/student-quiz-saved-detail";
import { getStudentSavedQuizSession } from "../../../../_components/tools/quiz-generator/student-quiz-saved-data";

export default async function QuizGeneratorSavedDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const session = getStudentSavedQuizSession(sessionId);

  if (!session) {
    notFound();
  }

  return <StudentQuizSavedDetail session={session} />;
}
