import { StudentQuizGeneratorPageClient } from "../../_components/tools/quiz-generator/student-quiz-generator-page-client";

export default async function QuizGeneratorPage({
  searchParams,
}: {
  searchParams: Promise<{ resourceId?: string }>;
}) {
  const { resourceId } = await searchParams;

  return (
    <StudentQuizGeneratorPageClient
      initialResourceId={typeof resourceId === "string" ? resourceId : null}
    />
  );
}
