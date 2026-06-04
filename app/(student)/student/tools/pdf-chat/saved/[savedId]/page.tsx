import { notFound } from "next/navigation";

import { StudentPdfChatSavedDetail } from "../../../../_components/tools/pdf-chat/student-pdf-chat-saved-detail";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentPdfChatHistoryItem } from "@/lib/student-pdf-chat-history";

export default async function PdfChatSavedDetailPage({
  params,
}: {
  params: Promise<{ savedId: string }>;
}) {
  const user = await requireStudentUser();
  const { savedId } = await params;
  const item = await getStudentPdfChatHistoryItem(user.id, savedId);

  if (!item) {
    notFound();
  }

  return <StudentPdfChatSavedDetail item={item} />;
}
