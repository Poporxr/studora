export type ChatMessage = {
  id?: string;
  role: "user" | "ai";
  streaming?: boolean;
  text: string;
};
