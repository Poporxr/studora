"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookCopy, Bookmark, FileUp, History, Lightbulb, MoreHorizontal, Sparkles, Trash2, Upload, X } from "lucide-react";
import { StudentBackButton } from "../../student-back-button";
import { FlashcardHero } from "./student-flashcard-generator-hero";
import { FlashcardResultView } from "./student-flashcard-generator-result-view";
import { StepBadge } from "./student-flashcard-generator-shared-ui";
import { MAX_CHARS, MAX_USAGE, MIN_TEXT_CHARS } from "./student-flashcard-generator-constants";
import type { CardStyle, ContentTab, Difficulty, FlashcardDeck } from "./student-flashcard-generator-types";

export function StudentFlashcardGeneratorWorkspace() {
  const [tab, setTab] = useState<ContentTab>("text");
  const [notes, setNotes] = useState("");
  const [usage, setUsage] = useState(5);
  const [cardCount, setCardCount] = useState(10);
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [style, setStyle] = useState<CardStyle>("Q&A (Front/Back)");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const helperText = useMemo(() => {
    if (difficulty === "Easy") return "Focus on direct facts and basic recall.";
    if (difficulty === "Hard") return "Cards will lean more conceptual and exam-like.";
    return "Balanced cards for revision and understanding.";
  }, [difficulty]);
  const generateDisabled =
    isGenerating ||
    usage >= MAX_USAGE ||
    (tab === "text" ? notes.trim().length < MIN_TEXT_CHARS : !pdfFile);

  const handleGenerate = async () => {
    if (usage >= MAX_USAGE) return;
    if (tab === "text" && notes.trim().length < MIN_TEXT_CHARS) return;
    if (tab === "pdf" && !pdfFile) return;

    setIsGenerating(true);
    setGenerationError(null);

    try {
      if (tab !== "text") {
        throw new Error("PDF flashcard generation needs text extraction and will be wired next.");
      }

      const response = await fetch("/api/student/tools/flashcard-generator/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cardCount,
          difficulty,
          notes: notes.trim(),
          style,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (FlashcardDeck & { error?: string })
        | null;

      if (!response.ok || !payload) {
        throw new Error(payload?.error || "Could not generate flashcards.");
      }

      setDeck({
        ...payload,
        cards: payload.cards.map((card, index) => ({
          ...card,
          id: card.id ?? `flashcard-${index + 1}`,
        })),
      });
      setActiveIndex(0);
      setShowBack(false);
      setUsage((current) => current + 1);
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : "Could not generate flashcards. Try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClear = () => {
    setNotes("");
    setPdfFile(null);
    setDeck(null);
    setActiveIndex(0);
    setShowBack(false);
    setGenerationError(null);
  };

  const handlePdf = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

  if (deck) {
    return (
      <FlashcardResultView
        activeIndex={activeIndex}
        deck={deck}
        onBack={() => setDeck(null)}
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
        onReset={handleClear}
        onSelect={setActiveIndex}
        setShowBack={setShowBack}
        showBack={showBack}
      />
    );
  }

  return (
    <div className="space-y-4 pb-1 sm:space-y-5">
      <div className="flex items-center justify-between">
        <StudentBackButton
          label="Back to tools"
          href="/student/tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        />

        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark flashcard generator"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
          <Link
            href="/student/tools/flashcard-generator/history"
            aria-label="Open flashcard history"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <History className="h-4 w-4" strokeWidth={2} />
          </Link>
          <button
            type="button"
            aria-label="More flashcard options"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>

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
              className="text-[13px] font-medium text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
            >
              How it works?
            </button>
          </div>

          {generationError ? (
            <p className="rounded-[14px] border border-rose-200 bg-rose-50 px-4 py-3 text-center text-[13px] font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
              {generationError}
            </p>
          ) : null}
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
                      ? "bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)]"
                      : "bg-transparent text-slate-600 hover:bg-white hover:text-[var(--student-accent)]"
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
                placeholder="Enter a topic like PCM, photosynthesis, linked lists, or paste your notes here..."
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
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)]"
                  : "border-[#cbd5e1] bg-slate-50"
              }`}
            >
              {pdfFile ? (
                <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3 text-left">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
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
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                    <Upload className="h-6 w-6" strokeWidth={2} />
                  </div>
                  <p className="text-[15px] font-semibold text-slate-900">Upload a PDF to generate cards</p>
                  <p className="mt-2 text-[13px] text-slate-500">
                    Drag and drop here or choose a file from your device.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--student-accent)] px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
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
              className="text-[13px] font-medium text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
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
                    className="rounded-full border border-[#e2e8f0] bg-white px-3 py-1.5 text-[12px] font-medium text-slate-600 transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[13px] leading-6 text-slate-500">{helperText}</p>
            </div>
          ) : null}

          <div className="mt-4 rounded-[18px] border border-[#e2e8f0] bg-slate-50 p-3.5 sm:p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
              <span className="rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-[#e2e8f0]">
                {cardCount} cards
              </span>
              <span className="rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-[#e2e8f0]">
                {difficulty}
              </span>
              <span className="rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-[#e2e8f0]">
                {style}
              </span>
            </div>

            <div className="grid grid-cols-[minmax(0,148px)_minmax(0,1fr)] gap-2.5 sm:grid-cols-[168px_minmax(0,1fr)]">
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] border border-[#e2e8f0] bg-white px-3 py-3 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100 sm:px-5 sm:text-[14px]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={2} />
                Clear
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generateDisabled}
                className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-3 py-3 text-[13px] font-semibold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-[14px]"
              >
                <Sparkles className="h-4 w-4" strokeWidth={2} />
                {isGenerating ? "Generating..." : "Generate Flashcards"}
              </button>
            </div>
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
