import { notFound } from "next/navigation";

import { StudentFlashcardHistoryDetail } from "../../../../_components/tools/flashcard-generator/student-flashcard-history-detail";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentFlashcardHistoryDeck } from "@/lib/student-flashcard-history";

export default async function FlashcardHistoryDetailPage({
  params,
}: {
  params: Promise<{ deckId: string }>;
}) {
  const { deckId } = await params;
  const user = await requireStudentUser();
  const deck = await getStudentFlashcardHistoryDeck({
    deckId,
    userId: user.id,
  });

  if (!deck) {
    notFound();
  }

  return <StudentFlashcardHistoryDetail deck={deck} />;
}
