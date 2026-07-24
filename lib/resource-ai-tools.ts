import { ResourceType } from "@/app/generated/prisma/client";

export type ResourceAiToolId =
  | "sage"
  | "pdf-chat"
  | "note-summarizer"
  | "quiz-generator"
  | "flashcard-generator"
  | "assignment-analyzer";

export type ResourceAiTool = {
  description: string;
  href: string;
  id: ResourceAiToolId;
  label: string;
};

export function getResourceAiTools(resourceType: ResourceType): ResourceAiTool[] {
  if (resourceType === ResourceType.CODE_TEMPLATE) {
    return [];
  }

  return [
    {
      id: "sage",
      label: "Ask Sage AI Assistant",
      description: "Chat with Sage to summarize, generate practice quizzes, explain concepts, or analyze this material.",
      href: "/student/tools/sage",
    },
  ];
}
