import { notFound } from "next/navigation";

import { StudentQuizSavedDetail } from "../../../../_components/tools/quiz-generator/student-quiz-saved-detail";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentQuizHistorySession } from "@/lib/student-quiz-history";

export default async function QuizGeneratorSavedDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const user = await requireStudentUser();
  const session = await getStudentQuizHistorySession({
    sessionId,
    userId: user.id,
  });

  if (!session) {
    notFound();
  }

  return <StudentQuizSavedDetail session={session} />;
}
