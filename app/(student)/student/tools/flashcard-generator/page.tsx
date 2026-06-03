import { StudentFlashcardGeneratorPageClient } from "../../_components/tools/flashcard-generator/student-flashcard-generator-page-client";

export default async function FlashcardGeneratorPage({
  searchParams,
}: {
  searchParams: Promise<{ resourceId?: string }>;
}) {
  const { resourceId } = await searchParams;

  return (
    <StudentFlashcardGeneratorPageClient
      initialResourceId={typeof resourceId === "string" ? resourceId : null}
    />
  );
}
