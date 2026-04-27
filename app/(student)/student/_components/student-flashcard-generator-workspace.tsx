"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BookCopy,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Lightbulb,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

type ContentTab = "text" | "pdf";
type Difficulty = "Easy" | "Medium" | "Hard";
type CardStyle = "Q&A (Front/Back)" | "Definition / Term" | "Prompt / Recall";

type Flashcard = {
  id: string;
  front: string;
  back: string;
};

const MAX_USAGE = 20;
const MAX_CHARS = 50000;
const MIN_TEXT_CHARS = 80;

const SAMPLE_FRONTS = [
  "What is the core concept introduced in this material?",
  "Which definition should you remember for revision?",
  "What practical example best explains this topic?",
  "What is the most important exam-ready takeaway here?",
  "How would you explain this concept in one sentence?",
  "What process or sequence is described in this note?",
];

const SAMPLE_BACKS = [
  "It focuses on the main idea, why it matters, and how it is applied in context.",
  "The key definition is the exact meaning of the topic and its use in study or practice.",
  "A practical example connects the concept to a familiar real-world or classroom scenario.",
  "The strongest takeaway is usually the rule, formula, structure, or principle likely to be tested.",
  "A strong one-sentence explanation should be short, clear, and specific enough for revision.",
  "The sequence highlights the main steps, order, or flow you should remember during recall.",
];

const PDF_SAMPLE_CARDS: Flashcard[] = [
  {
    id: "pdf-1",
    front: "What is a stack in data structures?",
    back: "A stack is a linear data structure that follows the LIFO principle. Items are added and removed from the top.",
  },
  {
    id: "pdf-2",
    front: "What operation adds an item to a stack?",
    back: "The push operation adds a new item to the top of the stack.",
  },
  {
    id: "pdf-3",
    front: "What operation removes an item from a stack?",
    back: "The pop operation removes the top item from the stack.",
  },
  {
    id: "pdf-4",
    front: "Why are stacks useful?",
    back: "Stacks are useful for undo systems, function calls, expression evaluation, and depth-first search.",
  },
];

function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[12px] font-bold text-white shadow-[0_4px_10px_rgba(79,70,229,0.3)]">
      {n}
    </span>
  );
}

function ProBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-[var(--student-accent-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
      Pro Tool
    </span>
  );
}

function FlashcardHero({ usage }: { usage: number }) {
  const usagePercent = Math.min((usage / MAX_USAGE) * 100, 100);

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] sm:rounded-[28px] sm:p-5 lg:p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,146,60,0.10),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.06),transparent_28%)]" />

      <div className="relative flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[18px] border border-orange-200/70 bg-[linear-gradient(180deg,#fff7ed_0%,#fdba74_100%)] shadow-[0_12px_26px_rgba(249,115,22,0.14)] sm:h-16 sm:w-16 sm:rounded-[20px] lg:h-[72px] lg:w-[72px]">
              <BookCopy
                className="h-6 w-6 text-orange-600 sm:h-7 sm:w-7 lg:h-8 lg:w-8"
                strokeWidth={2}
              />
            </div>

            <div className="min-w-0">
              <ProBadge />

              <h1 className="mt-2 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[22px] lg:text-[24px]">
                Flashcard Generator
              </h1>

              <p className="mt-1.5 max-w-[34rem] text-[13px] leading-5 text-slate-500 sm:text-[14px] sm:leading-6 lg:text-[15px]">
                Turn your notes into smart flashcards you can review faster,
                retain better, and revisit anytime.
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <div className="inline-flex w-full items-center justify-between rounded-[16px] border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-[13px] font-semibold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:w-auto sm:justify-start sm:rounded-full sm:bg-slate-50 sm:px-4">
              <span className="text-slate-500">Usage</span>
              <span className="ml-2 text-slate-900">
                <span className="text-indigo-600">{usage}</span> / {MAX_USAGE}
              </span>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
            <span>Usage Progress</span>
            <span>{Math.round(usagePercent)}%</span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/80">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#f59e0b_0%,#fb923c_55%,#6366f1_100%)] transition-all duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function buildCardsFromText(notes: string, count: number, style: CardStyle): Flashcard[] {
  const cleaned = notes.replace(/\s+/g, " ").trim();
  const chunks = cleaned
    .split(/[.!?]\s+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  return Array.from({ length: count }, (_, index) => {
    const chunk = chunks[index % Math.max(chunks.length, 1)] ?? "";
    const compactChunk = chunk || "your study material";
    const frontSeed = SAMPLE_FRONTS[index % SAMPLE_FRONTS.length];
    const backSeed = SAMPLE_BACKS[index % SAMPLE_BACKS.length];

    if (style === "Definition / Term") {
      return {
        id: `text-${index}`,
        front: `Key Term ${index + 1}: ${compactChunk.slice(0, 42)}`,
        back: `${compactChunk}. ${backSeed}`,
      };
    }

    if (style === "Prompt / Recall") {
      return {
        id: `text-${index}`,
        front: `Recall Prompt ${index + 1}: Explain ${compactChunk.slice(0, 52)}.`,
        back: `${backSeed} Use this note detail in your answer: ${compactChunk}.`,
      };
    }

    return {
      id: `text-${index}`,
      front: `${frontSeed} ${compactChunk.slice(0, 56)}${compactChunk.length > 56 ? "..." : ""}`,
      back: `${compactChunk}. ${backSeed}`,
    };
  });
}

function FlashcardPreview({
  cards,
  activeIndex,
  showBack,
  setShowBack,
  onPrev,
  onNext,
  style,
}: {
  cards: Flashcard[];
  activeIndex: number;
  showBack: boolean;
  setShowBack: (value: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
  style: CardStyle;
}) {
  const card = cards[activeIndex] ?? null;

  return (
    <div className="rounded-[22px] border border-[#d7def0] bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] p-4 shadow-[0_16px_34px_rgba(79,70,229,0.10)] sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-[15px] font-semibold text-slate-900">Preview</h3>
          <p className="mt-1 text-[12px] text-slate-500">{style}</p>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-[12px] font-medium text-slate-500">
            Sample Card {cards.length === 0 ? 0 : activeIndex + 1} of {cards.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={cards.length <= 1}
              aria-label="Previous card"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 transition hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={cards.length <= 1}
              aria-label="Next card"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 transition hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_52px_minmax(0,1fr)] lg:items-center">
        <div className="relative overflow-hidden rounded-[20px] border border-[#232f57] bg-[linear-gradient(180deg,#1b2342_0%,#11182f_100%)] p-4 text-white shadow-[0_18px_34px_rgba(15,23,42,0.24)] sm:p-5">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-6 top-0 h-24 w-24 rounded-full bg-violet-500/16 blur-2xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/18 to-transparent" />
          </div>
          <span className="relative inline-flex rounded-full bg-violet-500/16 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-violet-100 ring-1 ring-violet-300/18">
            Front
          </span>
          <p className="relative mt-12 min-h-[96px] text-[18px] font-medium leading-8 text-white sm:min-h-[120px] sm:text-[22px]">
            {card?.front ?? "Generate flashcards to preview your study cards here."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowBack(!showBack)}
          disabled={!card}
          aria-label="Flip flashcard preview"
          className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-indigo-200 bg-white text-indigo-600 shadow-[0_10px_22px_rgba(79,70,229,0.12)] transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeftRight className="h-4.5 w-4.5" strokeWidth={2.2} />
        </button>

        <div className="relative overflow-hidden rounded-[20px] border border-[#24344f] bg-[linear-gradient(180deg,#102c36_0%,#0f1d29_100%)] p-4 text-white shadow-[0_18px_34px_rgba(15,23,42,0.20)] sm:p-5">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-6 bottom-0 h-24 w-24 rounded-full bg-emerald-400/12 blur-2xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/18 to-transparent" />
          </div>
          <span className="relative inline-flex rounded-full bg-emerald-500/16 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-emerald-100 ring-1 ring-emerald-300/18">
            {showBack ? "Back" : "Answer"}
          </span>
          <p className="relative mt-8 min-h-[120px] text-[15px] leading-8 text-slate-100 sm:min-h-[140px] sm:text-[16px]">
            {showBack
              ? card?.back ?? "Your generated answers will appear here after you create cards."
              : "Tap the middle button to reveal the back of the card."}
          </p>
        </div>
      </div>
    </div>
  );
}

export function StudentFlashcardGeneratorWorkspace() {
  const [tab, setTab] = useState<ContentTab>("text");
  const [notes, setNotes] = useState("");
  const [usage, setUsage] = useState(5);
  const [cardCount, setCardCount] = useState(20);
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [style, setStyle] = useState<CardStyle>("Q&A (Front/Back)");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>(PDF_SAMPLE_CARDS);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showBack, setShowBack] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const helperText = useMemo(() => {
    if (difficulty === "Easy") return "Focus on direct facts and basic recall.";
    if (difficulty === "Hard") return "Cards will lean more conceptual and exam-like.";
    return "Balanced cards for revision and understanding.";
  }, [difficulty]);

  const handleGenerate = async () => {
    if (usage >= MAX_USAGE) return;
    if (tab === "text" && notes.trim().length < MIN_TEXT_CHARS) return;
    if (tab === "pdf" && !pdfFile) return;

    setIsGenerating(true);
    await new Promise((resolve) => setTimeout(resolve, 900));

    const nextCards =
      tab === "text"
        ? buildCardsFromText(notes, Math.min(cardCount, 6), style)
        : PDF_SAMPLE_CARDS.slice(0, Math.min(cardCount, PDF_SAMPLE_CARDS.length)).map((card, index) => ({
            ...card,
            id: `${card.id}-${index}`,
          }));

    setFlashcards(nextCards);
    setActiveIndex(0);
    setShowBack(false);
    setUsage((current) => current + 1);
    setIsGenerating(false);
  };

  const handleClear = () => {
    setNotes("");
    setPdfFile(null);
    setFlashcards([]);
    setActiveIndex(0);
    setShowBack(false);
  };

  const handlePdf = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

  return (
    <div className="space-y-4 pb-1 sm:space-y-5">
      <FlashcardHero usage={usage} />

      <div className="rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
        <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <StepBadge n={1} />
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                Add Your Content
              </h2>
            </div>
            <button
              type="button"
              className="text-[13px] font-medium text-indigo-600 transition hover:text-indigo-700"
            >
              How it works?
            </button>
          </div>
        </div>

        <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
          <div className="grid grid-cols-2 gap-2 rounded-[18px] bg-slate-100 p-1.5 sm:grid-cols-2">
            {(
              [
                {
                  id: "text" as const,
                  label: "Paste Text",
                  icon: Sparkles,
                },
                {
                  id: "pdf" as const,
                  label: "Upload PDF",
                  icon: FileUp,
                },
              ] satisfies { id: ContentTab; label: string; icon: typeof Sparkles }[]
            ).map(({ id, label, icon: Icon }) => {
              const active = tab === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center justify-center gap-2 rounded-[14px] px-4 py-3 text-[14px] font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)]"
                      : "bg-transparent text-slate-600 hover:bg-white hover:text-indigo-600"
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                  {label}
                </button>
              );
            })}
          </div>

          {tab === "text" ? (
            <div className="rounded-[20px] border border-[#e2e8f0] bg-slate-50 p-3 sm:p-4">
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value.slice(0, MAX_CHARS))}
                rows={8}
                placeholder="Paste your notes, textbook content, or study material here..."
                className="min-h-[180px] w-full resize-none bg-transparent text-[14px] leading-7 text-slate-800 outline-none placeholder:text-slate-400 sm:min-h-[210px]"
              />
              <div className="mt-2 flex justify-end text-[12px] text-slate-500">
                Min {MIN_TEXT_CHARS} · {notes.length.toLocaleString()} /{" "}
                {MAX_CHARS.toLocaleString()} characters
              </div>
            </div>
          ) : (
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                const file = event.dataTransfer.files[0];
                if (file) handlePdf(file);
              }}
              className={`rounded-[20px] border border-dashed p-5 text-center transition ${
                isDragging
                  ? "border-indigo-400 bg-indigo-50"
                  : "border-[#cbd5e1] bg-slate-50"
              }`}
            >
              {pdfFile ? (
                <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3 text-left">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
                    <BookCopy className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-slate-900">{pdfFile.name}</p>
                    <p className="text-[12px] text-slate-500">
                      {(pdfFile.size / 1024 / 1024).toFixed(1)} MB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPdfFile(null)}
                    aria-label="Remove PDF"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-slate-50 text-slate-500 transition hover:text-rose-500"
                  >
                    <X className="h-4 w-4" strokeWidth={2.3} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
                    <Upload className="h-6 w-6" strokeWidth={2} />
                  </div>
                  <p className="text-[15px] font-semibold text-slate-900">Upload a PDF to generate cards</p>
                  <p className="mt-2 text-[13px] text-slate-500">
                    Drag and drop here or choose a file from your device.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.22)] transition hover:bg-indigo-700"
                  >
                    <Upload className="h-4 w-4" strokeWidth={2} />
                    Choose PDF
                  </button>
                </>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(event) => {
                  if (event.target.files?.[0]) {
                    handlePdf(event.target.files[0]);
                  }
                }}
              />
            </div>
          )}

          <div className="grid grid-cols-[minmax(0,148px)_minmax(0,1fr)] gap-2.5 sm:grid-cols-[168px_minmax(0,1fr)]">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3 py-3 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100 sm:px-5 sm:text-[14px]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={2} />
              Clear
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={
                isGenerating ||
                usage >= MAX_USAGE ||
                (tab === "text" ? notes.trim().length < MIN_TEXT_CHARS : !pdfFile)
              }
              className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] bg-indigo-600 px-3 py-3 text-[13px] font-semibold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-[14px]"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} />
              {isGenerating ? "Generating..." : "Generate Flashcards"}
            </button>
          </div>
        </div>

        <div className="border-t border-[#e2e8f0] px-4 py-4 sm:px-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <StepBadge n={2} />
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                Customize
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAdvanced((current) => !current)}
              className="text-[13px] font-medium text-indigo-600 transition hover:text-indigo-700"
            >
              {showAdvanced ? "Hide Advanced" : "Advanced"}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <label className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-2.5 sm:rounded-[18px] sm:p-3.5">
              <span className="mb-2 block text-[11px] font-medium text-slate-500 sm:text-[12px]">
                No. of Cards
              </span>
              <select
                value={cardCount}
                onChange={(event) => setCardCount(Number(event.target.value))}
                className="w-full bg-transparent text-[12px] font-semibold text-slate-900 outline-none sm:text-[14px]"
              >
                {[5, 10, 15].map((value) => (
                  <option key={value} value={value}>
                    {value} Cards
                  </option>
                ))}
              </select>
            </label>

            <label className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-2.5 sm:rounded-[18px] sm:p-3.5">
              <span className="mb-2 block text-[11px] font-medium text-slate-500 sm:text-[12px]">
                Difficulty Level
              </span>
              <select
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value as Difficulty)}
                className="w-full bg-transparent text-[12px] font-semibold text-slate-900 outline-none sm:text-[14px]"
              >
                {["Easy", "Medium", "Hard"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-2.5 sm:rounded-[18px] sm:p-3.5">
              <span className="mb-2 block text-[11px] font-medium text-slate-500 sm:text-[12px]">
                Card Style
              </span>
              <select
                value={style}
                onChange={(event) => setStyle(event.target.value as CardStyle)}
                className="w-full bg-transparent text-[12px] font-semibold text-slate-900 outline-none sm:text-[14px]"
              >
                {[
                  "Q&A (Front/Back)",
                  "Definition / Term",
                  "Prompt / Recall",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {showAdvanced ? (
            <div className="mt-3 rounded-[18px] border border-[#e2e8f0] bg-slate-50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                {["Key terms", "Definitions", "Examples", "Exam recall"].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="rounded-full border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[13px] leading-6 text-slate-500">{helperText}</p>
            </div>
          ) : null}

          <div className="mt-4">
            <FlashcardPreview
              cards={flashcards}
              activeIndex={activeIndex}
              showBack={showBack}
              setShowBack={setShowBack}
              onPrev={() =>
                setActiveIndex((current) =>
                  current === 0 ? Math.max(flashcards.length - 1, 0) : current - 1,
                )
              }
              onNext={() =>
                setActiveIndex((current) =>
                  flashcards.length === 0 ? 0 : (current + 1) % flashcards.length,
                )
              }
              style={style}
            />
          </div>

          <div className="mt-4 rounded-[24px] border border-[#e2e8f0] bg-white px-4 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-1 ring-emerald-200">
                <Lightbulb className="h-4.5 w-4.5" strokeWidth={2} />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-slate-900">
                  Tip: Clear and concise notes produce better flashcards.
                </p>
                <p className="mt-1 text-[13px] leading-6 text-slate-500">
                  Shorter, focused study material makes the generated fronts and backs more useful for quick revision.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
