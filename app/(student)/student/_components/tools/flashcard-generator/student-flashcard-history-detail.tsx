"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type { StudentFlashcardHistoryItem } from "@/lib/student-flashcard-history";
import { FlashcardResultView } from "./student-flashcard-generator-result-view";

export function StudentFlashcardHistoryDetail({
  deck,
}: {
  deck: StudentFlashcardHistoryItem;
}) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);

  return (
    <FlashcardResultView
      activeIndex={activeIndex}
      deck={deck}
      onBack={() => router.push("/student/tools/flashcard-generator/history")}
      onNext={() => {
        setActiveIndex((current) =>
          deck.cards.length === 0 ? 0 : (current + 1) % deck.cards.length,
        );
        setShowBack(false);
      }}
      onPrev={() => {
        setActiveIndex((current) =>
          current === 0 ? Math.max(deck.cards.length - 1, 0) : current - 1,
        );
        setShowBack(false);
      }}
      onReset={() => router.push("/student/tools/flashcard-generator")}
      onSelect={setActiveIndex}
      setShowBack={setShowBack}
      showBack={showBack}
    />
  );
}
