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
  cards: Flashcard[];
  description: string;
  difficulty: Difficulty;
  sessionId?: string;
  style: CardStyle;
  title: string;
};
