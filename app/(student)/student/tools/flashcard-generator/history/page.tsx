import { StudentFlashcardHistoryClient } from "../../../_components/tools/flashcard-generator/student-flashcard-history-client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentFlashcardHistory } from "@/lib/student-flashcard-history";

export default async function FlashcardHistoryPage() {
  const user = await requireStudentUser();
  const history = await getStudentFlashcardHistory(user.id);

  return <StudentFlashcardHistoryClient history={history} />;
}
