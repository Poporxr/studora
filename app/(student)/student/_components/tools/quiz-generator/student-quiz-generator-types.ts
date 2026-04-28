export type ContentTab = "text" | "pdf";
export type QuestionType = "Multiple Choice" | "True / False" | "Mixed";

export type QuizSettings = {
  count: number;
  questionType: QuestionType;
  includeExplanations: boolean;
};

export type PreviewQuestion = {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};
