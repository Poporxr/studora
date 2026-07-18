import { ResourceType } from "@/app/generated/prisma/client";

export type ResourceAiToolId =
  | "assignment-analyzer"
  | "flashcard-generator"
  | "note-summarizer"
  | "pdf-chat"
  | "quiz-generator";

export type ResourceAiTool = {
  description: string;
  href: string;
  id: ResourceAiToolId;
  label: string;
};

function tool({
  description,
  href,
  id,
  label,
}: ResourceAiTool): ResourceAiTool {
  return { description, href, id, label };
}

const noteSummarizer = tool({
  description: "Create a structured summary from the resource.",
  href: "/student/tools/ai-note-summarizer",
  id: "note-summarizer",
  label: "Summarizer",
});

const quizGenerator = tool({
  description: "Turn the resource into practice questions.",
  href: "/student/tools/quiz-generator",
  id: "quiz-generator",
  label: "Quiz Generator",
});

const flashcardGenerator = tool({
  description: "Create quick revision cards from the material.",
  href: "/student/tools/flashcard-generator",
  id: "flashcard-generator",
  label: "Flashcards",
});

const assignmentAnalyzer = tool({
  description: "Break down the question, requirements, and answer direction.",
  href: "/student/tools/assignment-analyzer",
  id: "assignment-analyzer",
  label: "Assignment Analyzer",
});

const pdfChat = tool({
  description: "Chat, get quizzed, or get a summary from the prepared resource.",
  href: "/student/tools/pdf-chat",
  id: "pdf-chat",
  label: "Sage",
});

export function getResourceAiTools(resourceType: ResourceType) {
  if (resourceType === ResourceType.PAST_QUESTION) {
    return [pdfChat, quizGenerator, flashcardGenerator];
  }

  if (resourceType === ResourceType.PAST_QUESTION_SOLUTION) {
    return [pdfChat, quizGenerator, flashcardGenerator, noteSummarizer];
  }

  if (resourceType === ResourceType.ASSIGNMENT) {
    return [assignmentAnalyzer];
  }

  if (resourceType === ResourceType.ASSIGNMENT_SOLUTION) {
    return [assignmentAnalyzer, pdfChat, noteSummarizer, flashcardGenerator];
  }

  if (resourceType === ResourceType.CODE_TEMPLATE) {
    return [];
  }

  if (resourceType === ResourceType.CHEAT_SHEET) {
    return [pdfChat, flashcardGenerator, quizGenerator];
  }

  return [pdfChat, noteSummarizer, quizGenerator, flashcardGenerator];
}
