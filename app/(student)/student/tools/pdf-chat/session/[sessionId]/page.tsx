import { StudentPdfChatPageClient } from "../../../../_components/tools/pdf-chat/student-pdf-chat-page-client";

export const dynamic = "force-dynamic";

export default async function PdfChatSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  return (
    <StudentPdfChatPageClient
      backHref="/student/tools/pdf-chat/saved"
      entryMode="session"
      initialSessionId={sessionId}
    />
  );
}
