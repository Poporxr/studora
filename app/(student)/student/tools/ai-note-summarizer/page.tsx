import { StudentAiSummarizer } from "../../_components/tools/ai-note-summarizer/student-ai-summarizer";

export default async function AiSummarizerPage({
  searchParams,
}: {
  searchParams: Promise<{ resourceId?: string }>;
}) {
  const { resourceId } = await searchParams;

  return (
    <StudentAiSummarizer
      key={typeof resourceId === "string" ? resourceId : "text"}
      initialResourceId={typeof resourceId === "string" ? resourceId : null}
    />
  );
}
