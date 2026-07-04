"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookCopy,
  BookOpen,
  FileUp,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { FlashcardHero } from "./student-flashcard-generator-hero";
import { FlashcardResultView } from "./student-flashcard-generator-result-view";
import { StepBadge } from "./student-flashcard-generator-shared-ui";
import { MAX_CHARS, MAX_USAGE, MIN_TEXT_CHARS } from "./student-flashcard-generator-constants";
import {
  getTemporaryPdfStatusLabel,
  useTemporaryPdfPreparation,
} from "../shared/temporary-pdf-extraction";
import type {
  CardStyle,
  ContentTab,
  Difficulty,
  Flashcard,
  FlashcardDeck,
} from "./student-flashcard-generator-types";

type GenerateFlashcardsResponse = {
  cards: Flashcard[];
  description: string;
  error?: string;
  sessionId: string;
  title: string;
};

type ResourceFlashcardContext = {
  document: {
    chunkCount: number;
    id: string;
    processingError: string | null;
    processingStatus: string;
  };
  error?: string;
  resource: {
    fileName: string;
    id: string;
    pageCount: number | null;
    title: string;
    type: string;
  };
  truncated: boolean;
};

export function StudentFlashcardGeneratorWorkspace({
  initialResourceId,
  onStandaloneChange,
}: {
  initialResourceId?: string | null;
  onStandaloneChange?: (standalone: boolean) => void;
}) {
  const [tab, setTab] = useState<ContentTab>("text");
  const [notes, setNotes] = useState("");
  const [usage, setUsage] = useState(5);
  const [cardCount, setCardCount] = useState(20);
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [style, setStyle] = useState<CardStyle>("Q&A (Front/Back)");
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [resourceContext, setResourceContext] =
    useState<ResourceFlashcardContext | null>(null);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [resourceLoading, setResourceLoading] = useState(Boolean(initialResourceId));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resourceMode = Boolean(initialResourceId);
  const pdfPreparation = useTemporaryPdfPreparation("flashcard-generator-upload");
  const pdfFile = pdfPreparation.file;

  const helperText = useMemo(() => {
    if (difficulty === "Easy") return "Focus on direct facts and basic recall.";
    if (difficulty === "Hard") return "Cards will lean more conceptual and exam-like.";
    return "Balanced cards for revision and understanding.";
  }, [difficulty]);

  useEffect(() => {
    onStandaloneChange?.(Boolean(deck));

    return () => {
      onStandaloneChange?.(false);
    };
  }, [deck, onStandaloneChange]);

  useEffect(() => {
    if (!initialResourceId) return;

    let cancelled = false;
    const resourceId = initialResourceId;

    async function loadResourceContext() {
      setResourceLoading(true);
      setResourceError(null);

      try {
        const response = await fetch(
          `/api/student/resources/${encodeURIComponent(
            resourceId,
          )}/ai-context?tool=flashcard-generator`,
          { cache: "no-store" },
        );
        const payload = (await response.json().catch(() => null)) as
          | ResourceFlashcardContext
          | null;

        if (!response.ok || !payload) {
          throw new Error(payload?.error ?? "Could not load this resource.");
        }

        if (!cancelled) {
          setResourceContext(payload);
        }
      } catch (error) {
        if (!cancelled) {
          setResourceError(
            error instanceof Error
              ? error.message
              : "Could not load this resource.",
          );
          setResourceContext(null);
        }
      } finally {
        if (!cancelled) {
          setResourceLoading(false);
        }
      }
    }

    void loadResourceContext();

    return () => {
      cancelled = true;
    };
  }, [initialResourceId]);

  const handleGenerate = async () => {
    if (usage >= MAX_USAGE) return;
    if (resourceMode && !resourceContext) return;
    if (!resourceMode && tab === "text" && notes.trim().length < MIN_TEXT_CHARS) return;
    if (!resourceMode && tab === "pdf" && !pdfPreparation.uploadedDocumentId) return;

    setIsGenerating(true);
    setGenerationError(null);
    setShowGenerateModal(false);

    try {
      const response = await fetch("/api/student/tools/flashcard-generator/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          resourceMode && initialResourceId
            ? {
                cardCount,
                difficulty,
                resourceId: initialResourceId,
                style,
              }
            : !resourceMode && tab === "pdf"
              ? {
                  cardCount,
                  difficulty,
                  uploadedDocumentId: pdfPreparation.uploadedDocumentId,
                  style,
                }
              : {
                  cardCount,
                  difficulty,
                  input: notes.trim(),
                  style,
                },
        ),
      });
      const payload = (await response.json().catch(() => null)) as
        | GenerateFlashcardsResponse
        | null;

      if (!response.ok || !payload) {
        throw new Error(payload?.error ?? "Could not generate flashcards.");
      }

      setDeck({
        cards: payload.cards,
        description: payload.description,
        difficulty,
        sessionId: payload.sessionId,
        style,
        title: payload.title,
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
    pdfPreparation.clear();
    setDeck(null);
    setActiveIndex(0);
    setShowBack(false);
    setGenerationError(null);
  };

  const handlePdf = (file: File) => {
    void pdfPreparation.prepare(file);
  };
  const canGenerate =
    !isGenerating &&
    usage < MAX_USAGE &&
    (resourceMode
      ? Boolean(resourceContext) && !resourceLoading
      : tab === "text"
        ? notes.trim().length >= MIN_TEXT_CHARS
        : Boolean(pdfPreparation.uploadedDocumentId) && !pdfPreparation.isProcessing);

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
      <FlashcardHero usage={usage} />

      <div className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)]">
        <div className="border-b border-[var(--student-border)] px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <StepBadge n={1} />
              <h2 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
                {resourceMode ? "Selected resource" : "Add Your Content"}
              </h2>
            </div>
            <button
              type="button"
              className="text-[13px] font-medium text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
            >
              How it works?
            </button>
          </div>
        </div>

        <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
          {resourceMode ? (
            <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3 sm:p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-[13px] font-semibold text-[var(--student-text)]">
                  Selected resource
                </p>
                <Link
                  href="/student/tools/flashcard-generator"
                  className="text-[13px] font-semibold text-[var(--student-accent)]"
                >
                  Remove
                </Link>
              </div>

              {resourceLoading ? (
                <div className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--student-accent)]" />
                  <p className="text-[13px] font-semibold text-[var(--student-text-muted)]">
                    Loading resource...
                  </p>
                </div>
              ) : null}

              {!resourceLoading && resourceError ? (
                <div className="rounded-[14px] border border-rose-500/20 bg-rose-500/10 px-3 py-3">
                  <p className="text-[13px] font-bold text-rose-500">
                    {resourceError}
                  </p>
                  <p className="mt-1 text-[12px] font-medium leading-5 text-[var(--student-text-muted)]">
                    Open the tool normally and paste the content manually for now.
                  </p>
                </div>
              ) : null}

              {!resourceLoading && resourceContext ? (
                <div className="flex items-start gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                    <BookOpen className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-[var(--student-text)]">
                      {resourceContext.resource.title}
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--student-text-muted)]">
                      {resourceContext.resource.pageCount
                        ? `${resourceContext.resource.pageCount} pages`
                        : "Prepared resource"}{" "}
                      {resourceContext.resource.fileName
                        ? `- ${resourceContext.resource.fileName}`
                        : ""}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 rounded-[18px] bg-[var(--student-surface-alt)] p-1.5 sm:grid-cols-2">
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
                        : "bg-transparent text-[var(--student-text-muted)] hover:bg-[var(--student-surface)] hover:text-[var(--student-accent)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {!resourceMode && tab === "text" ? (
            <div className="rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-3 sm:p-4">
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value.slice(0, MAX_CHARS))}
                rows={8}
                placeholder="Paste your notes, textbook content, or study material here..."
                className="min-h-[180px] w-full resize-none bg-transparent text-[14px] leading-7 text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-muted)] sm:min-h-[210px]"
              />
              <div className="mt-2 flex justify-end text-[12px] text-[var(--student-text-muted)]">
                Min {MIN_TEXT_CHARS} · {notes.length.toLocaleString()} /{" "}
                {MAX_CHARS.toLocaleString()} characters
              </div>
            </div>
          ) : null}

          {!resourceMode && tab === "pdf" ? (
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
                  : "border-[var(--student-border)] bg-[var(--student-surface-alt)]"
              }`}
            >
              {pdfFile ? (
                <div className="flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 text-left">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                    <BookCopy className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-[var(--student-text)]">{pdfFile.name}</p>
                    <p className="text-[12px] text-[var(--student-text-muted)]">
                      {pdfPreparation.status === "idle"
                        ? `${(pdfFile.size / 1024 / 1024).toFixed(1)} MB`
                        : getTemporaryPdfStatusLabel(pdfPreparation.status)}
                    </p>
                  </div>
                  {pdfPreparation.isProcessing ? (
                    <div
                      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{
                        background: `conic-gradient(var(--student-accent) ${pdfPreparation.progress * 3.6}deg, rgba(148,163,184,0.22) 0deg)`,
                      }}
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--student-surface)] text-[10px] font-black text-[var(--student-accent)]">
                        {Math.round(pdfPreparation.progress)}
                      </span>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={pdfPreparation.clear}
                    disabled={pdfPreparation.isProcessing}
                    aria-label="Remove PDF"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:text-rose-500"
                  >
                    <X className="h-4 w-4" strokeWidth={2.3} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                    <Upload className="h-6 w-6" strokeWidth={2} />
                  </div>
                  <p className="text-[15px] font-semibold text-[var(--student-text)]">Upload a PDF for flashcards</p>
                  <p className="mt-2 text-[13px] text-[var(--student-text-muted)]">
                    We will extract the readable text and generate cards from it.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-[13px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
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
                  event.currentTarget.value = "";
                }}
              />
            </div>
          ) : null}

          <div className="grid grid-cols-[minmax(0,148px)_minmax(0,1fr)] gap-2.5 sm:grid-cols-[168px_minmax(0,1fr)]">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-3 text-[13px] font-semibold text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface)] sm:px-5 sm:text-[14px]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={2} />
              Clear
            </button>
            <button
              type="button"
              onClick={() => setShowGenerateModal(true)}
              disabled={!canGenerate}
              className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[10px] bg-slate-950 px-3 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 sm:px-5"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} />
              {isGenerating
                ? "Generating..."
                : "Generate Flashcards"}
            </button>
          </div>
          {generationError ? (
            <p className="rounded-[13px] border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
              {generationError}
            </p>
          ) : null}
          {pdfPreparation.error && tab === "pdf" ? (
            <p className="rounded-[13px] border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
              {pdfPreparation.error}
            </p>
          ) : null}
        </div>

      </div>

      {showGenerateModal ? (
        <div className="fixed inset-0 z-[95] flex items-end bg-black/55 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] pt-4 backdrop-blur-sm dark:bg-black/75 sm:items-center sm:justify-center sm:py-4">
          <div className="w-full overflow-hidden rounded-[22px] border border-[#e2e8f0] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.24)] dark:border-white/10 dark:bg-[#070a0f] sm:max-w-md">
            <div className="flex items-start justify-between gap-3 border-b border-[#e2e8f0] px-4 py-3 dark:border-white/10">
              <div>
                <p className="text-[14px] font-bold text-slate-950 dark:text-white">
                  Generate flashcards
                </p>
                <p className="mt-1 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
                  Choose the deck settings before creating your cards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                aria-label="Close flashcard settings"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2.3} />
              </button>
            </div>

            <div className="space-y-3 px-4 py-4">
              <label className="block rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="mb-2 block text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                  Number of cards
                </span>
                <select
                  value={cardCount}
                  onChange={(event) => setCardCount(Number(event.target.value))}
                  className="w-full bg-transparent text-[14px] font-semibold text-slate-950 outline-none dark:text-white"
                >
                  {[5, 10, 15, 20, 25, 30].map((value) => (
                    <option key={value} value={value}>
                      {value} cards
                    </option>
                  ))}
                </select>
              </label>

              <label className="block rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="mb-2 block text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                  Difficulty
                </span>
                <select
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value as Difficulty)}
                  className="w-full bg-transparent text-[14px] font-semibold text-slate-950 outline-none dark:text-white"
                >
                  {["Easy", "Medium", "Hard"].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                <span className="mb-2 block text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                  Card style
                </span>
                <select
                  value={style}
                  onChange={(event) => setStyle(event.target.value as CardStyle)}
                  className="w-full bg-transparent text-[14px] font-semibold text-slate-950 outline-none dark:text-white"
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

              <div className="rounded-[16px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-2.5">
                <p className="text-[12.5px] leading-5 text-slate-700 dark:text-slate-200">
                  {helperText}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-2 border-t border-[#e2e8f0] px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-3 dark:border-white/10 sm:py-3">
              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                className="inline-flex items-center justify-center rounded-[13px] border border-[#e2e8f0] bg-white px-4 py-3 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={!canGenerate || isGenerating}
                className="inline-flex items-center justify-center gap-2 rounded-[13px] bg-slate-950 px-4 py-3 text-[13px] font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {isGenerating ? "Generating..." : "Generate deck"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
