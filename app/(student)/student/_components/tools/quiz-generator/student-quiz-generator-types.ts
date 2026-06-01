export type ContentTab = "text" | "pdf";
export type QuestionType = "Multiple Choice" | "True / False" | "Mixed";
export type QuizSourceMode = "Auto" | "From content only" | "Expand topic with AI";
export type QuizDifficulty = "Easy" | "Medium" | "Hard" | "Mixed";

export type QuizSettings = {
  count: number;
  difficulty: QuizDifficulty;
  questionType: QuestionType;
  sourceMode: QuizSourceMode;
  includeExplanations: boolean;
};

export type PreviewQuestion = {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};
