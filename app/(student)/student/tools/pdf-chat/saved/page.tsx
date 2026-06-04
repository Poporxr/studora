import { StudentPdfChatSavedClient } from "../../../_components/tools/pdf-chat/student-pdf-chat-saved-client";
import { requireStudentUser } from "@/lib/auth/current-user";
import { getStudentPdfChatHistory } from "@/lib/student-pdf-chat-history";

export const dynamic = "force-dynamic";

export default async function PdfChatSavedPage() {
  const user = await requireStudentUser();
  const savedChats = await getStudentPdfChatHistory(user.id);

  return <StudentPdfChatSavedClient savedChats={savedChats} />;
}
