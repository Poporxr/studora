import { ResourceType } from "@/app/generated/prisma/client";

export type ResourceAiToolId =
  | "sage";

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
      label: "Ask Sage",
      description: "Chat with Sage about this material, pull out the key ideas, and ask follow-up study questions.",
      href: "/student/sage",
    },
  ];
}
