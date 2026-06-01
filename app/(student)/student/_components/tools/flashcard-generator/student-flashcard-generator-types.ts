export type ContentTab = "text" | "pdf";
export type Difficulty = "Easy" | "Medium" | "Hard";
export type CardStyle = "Q&A (Front/Back)" | "Definition / Term" | "Prompt / Recall";

export type Flashcard = {
  id: string;
  front: string;
  back: string;
  hint?: string;
};

export type FlashcardDeck = {
  sessionId?: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  style: CardStyle;
  cards: Flashcard[];
};
