import { StudentFlashcardHistoryClient } from "../../../_components/tools/flashcard-generator/student-flashcard-history-client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentFlashcardHistoryDecks } from "@/lib/student-flashcard-history";

export default async function FlashcardHistoryPage() {
  const user = await requireStudentUser();
  const decks = await getStudentFlashcardHistoryDecks(user.id);

  return <StudentFlashcardHistoryClient decks={decks} />;
}
