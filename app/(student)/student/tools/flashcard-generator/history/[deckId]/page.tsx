import { notFound } from "next/navigation";

import { StudentFlashcardHistoryDetail } from "../../../../_components/tools/flashcard-generator/student-flashcard-history-detail";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentFlashcardHistoryItem } from "@/lib/student-flashcard-history";

export default async function FlashcardHistoryDetailPage({
  params,
}: {
  params: Promise<{ deckId: string }>;
}) {
  const user = await requireStudentUser();
  const { deckId } = await params;
  const deck = await getStudentFlashcardHistoryItem({
    deckId,
    userId: user.id,
  });

  if (!deck) {
    notFound();
  }

  return <StudentFlashcardHistoryDetail deck={deck} />;
}
