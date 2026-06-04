export type StudentPdfChatMessage = {
  role: "student" | "ai";
  text: string;
};

export type StudentPdfChatSavedItem = {
  id: string;
  title: string;
  pdfName: string;
  pdfSize: string;
  course: string;
  createdAt: string;
  questionCount: number;
  status: "Saved" | "Completed";
  summary: string;
  messages: StudentPdfChatMessage[];
  suggestedActions: string[];
  continueHref: string | null;
};

export const STUDENT_PDF_CHAT_SAVED_PAGE_SIZE = 4;
