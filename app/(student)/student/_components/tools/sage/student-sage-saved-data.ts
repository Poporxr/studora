export type StudentSageChatMessage = {
  role: "student" | "ai";
  text: string;
};

export type StudentSageChatSavedItem = {
  id: string;
  title: string;
  pdfName: string;
  pdfSize: string;
  course: string;
  createdAt: string;
  questionCount: number;
  status: "Saved" | "Completed";
  summary: string;
  messages: StudentSageChatMessage[];
  suggestedActions: string[];
  continueHref: string | null;
};

export const STUDENT_SAGE_SAVED_PAGE_SIZE = 4;
