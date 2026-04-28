import { notFound } from "next/navigation";

import { StudentPdfChatSavedDetail } from "../../../../_components/tools/pdf-chat/student-pdf-chat-saved-detail";
import { getStudentPdfChatSavedItem } from "../../../../_components/tools/pdf-chat/student-pdf-chat-saved-data";

export default async function PdfChatSavedDetailPage({
  params,
}: {
  params: Promise<{ savedId: string }>;
}) {
  const { savedId } = await params;
  const item = getStudentPdfChatSavedItem(savedId);

  if (!item) {
    notFound();
  }

  return <StudentPdfChatSavedDetail item={item} />;
}
