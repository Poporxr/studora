import { StudentPdfChatPageClient } from "../../_components/tools/pdf-chat/student-pdf-chat-page-client";

export default async function PdfChatPage({
  searchParams,
}: {
  searchParams: Promise<{ resourceId?: string; uploadedDocumentId?: string }>;
}) {
  const { resourceId, uploadedDocumentId } = await searchParams;

  return (
    <StudentPdfChatPageClient
      entryMode={typeof resourceId === "string" ? "resource" : "manual"}
      initialResourceId={typeof resourceId === "string" ? resourceId : null}
      initialUploadedDocumentId={
        typeof uploadedDocumentId === "string" ? uploadedDocumentId : null
      }
    />
  );
}
