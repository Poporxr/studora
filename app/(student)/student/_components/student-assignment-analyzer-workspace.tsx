"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardPen,
  FileText,
  History,
  Lightbulb,
  ListChecks,
  MoreHorizontal,
  PenLine,
  RotateCcw,
  Share2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

type InputTab = "text" | "upload";
type ResultTab = "outline" | "structure" | "keyPoints" | "references";
type Tone = "Academic" | "Simple" | "Professional";
type DetailLevel = "Brief" | "Moderate" | "Detailed";
type PointOfView = "Third Person" | "First Person" | "Neutral";

type AssignmentAnalysis = {
  title: string;
  courseCode: string;
  wordCount: string;
  tone: Tone;
  detailLevel: DetailLevel;
  pointOfView: PointOfView;
  includeReferences: boolean;
  sections: Array<{
    title: string;
    purpose: string;
    wordShare: string;
  }>;
  keyPoints: string[];
  references: string[];
  openingPreview: string;
};

const MAX_CHARS = 5000;
const MAX_USAGE = 20;
const MIN_TEXT_CHARS = 80;

const resultTabs: Array<{ id: ResultTab; label: string }> = [
  { id: "outline", label: "Outline" },
  { id: "structure", label: "Structure" },
  { id: "keyPoints", label: "Key Points" },
  { id: "references", label: "References" },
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

function AssignmentAnalyzerHero({ usage }: { usage: number }) {
  const usagePercent = Math.min((usage / MAX_USAGE) * 100, 100);

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] sm:rounded-[28px] sm:p-5 lg:p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(124,58,237,0.11),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.07),transparent_28%)]" />

      <div className="relative flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:gap-4">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-[18px] border border-violet-200/70 bg-[linear-gradient(180deg,#f5f3ff_0%,#c4b5fd_100%)] shadow-[0_12px_26px_rgba(124,58,237,0.14)] sm:h-16 sm:w-16 sm:rounded-[20px] lg:h-[72px] lg:w-[72px]">
              <ClipboardPen
                className="h-6 w-6 text-violet-600 sm:h-7 sm:w-7 lg:h-8 lg:w-8"
                strokeWidth={2}
              />
            </div>

            <div className="min-w-0">
              <ProBadge />

              <h1 className="mt-2 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[22px] lg:text-[24px]">
                Assignment Analyzer
              </h1>

              <p className="mt-1.5 max-w-[34rem] text-[13px] leading-5 text-slate-500 sm:text-[14px] sm:leading-6 lg:text-[15px]">
                Understand what an assignment is asking for, how to approach it,
                and the structure to follow before you start writing.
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
              className="h-full rounded-full bg-[linear-gradient(90deg,#7c3aed_0%,#6366f1_55%,#0ea5e9_100%)] transition-all duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function inferAssignmentTitle(text: string, courseCode: string) {
  const firstLine = text
    .split(/\n+/)
    .map((line) => line.trim())
    .find(Boolean);

  if (firstLine) {
    return firstLine.length > 72 ? `${firstLine.slice(0, 72)}...` : firstLine;
  }

  return courseCode ? `${courseCode.toUpperCase()} Assignment` : "Assignment Brief";
}

function buildAssignmentAnalysis({
  text,
  courseCode,
  wordCount,
  tone,
  detailLevel,
  pointOfView,
  includeReferences,
  fileName,
}: {
  text: string;
  courseCode: string;
  wordCount: string;
  tone: Tone;
  detailLevel: DetailLevel;
  pointOfView: PointOfView;
  includeReferences: boolean;
  fileName?: string;
}): AssignmentAnalysis {
  const title = fileName
    ? fileName.replace(/\.[^.]+$/, "")
    : inferAssignmentTitle(text, courseCode);
  const numericWordCount = Number(wordCount.replace(/\D/g, "")) || 1500;
  const wantsExamples = /example|case|practical|apply|application/i.test(text);
  const wantsCompare = /compare|contrast|differentiate|versus|vs/i.test(text);
  const wantsEvaluate = /evaluate|assess|critically|discuss|justify/i.test(text);

  const sections = [
    {
      title: "Introduction",
      purpose:
        "Define the topic, restate the assignment task, and state the direction of the answer.",
      wordShare: "10%",
    },
    {
      title: wantsCompare ? "Concept Comparison" : "Background and Key Concepts",
      purpose: wantsCompare
        ? "Explain each side of the comparison using clear criteria before judging differences."
        : "Explain the main terms, theories, or context needed to understand the topic.",
      wordShare: "20%",
    },
    {
      title: wantsEvaluate ? "Critical Analysis" : "Main Discussion",
      purpose: wantsEvaluate
        ? "Assess the strongest arguments, limits, strengths, and implications of the topic."
        : "Develop the main points in a logical order, with each paragraph focused on one idea.",
      wordShare: "30%",
    },
    {
      title: wantsExamples ? "Examples and Application" : "Evidence and Explanation",
      purpose: wantsExamples
        ? "Use relevant examples, cases, or classroom material to show how the answer works in practice."
        : "Support the discussion with evidence, definitions, course materials, or credible sources.",
      wordShare: "25%",
    },
    {
      title: "Conclusion",
      purpose:
        "Summarize the answer, connect back to the question, and avoid introducing new points.",
      wordShare: "15%",
    },
  ];

  return {
    title,
    courseCode: courseCode.trim().toUpperCase() || "Course not set",
    wordCount: `${numericWordCount.toLocaleString()} words`,
    tone,
    detailLevel,
    pointOfView,
    includeReferences,
    sections,
    keyPoints: [
      "Start by identifying the command word, such as discuss, explain, compare, or evaluate.",
      "Turn the assignment question into a thesis or clear answer direction before writing.",
      "Use one main idea per paragraph and connect each paragraph back to the assignment task.",
      "Add course concepts and examples before writing the conclusion.",
      includeReferences
        ? "Keep a reference list and cite every borrowed idea in the required style."
        : "Even without formal references, keep track of the sources or class notes used.",
    ],
    references: includeReferences
      ? [
          "Course lecture notes or module handbook",
          "Recommended textbook chapter for the topic",
          "Two recent journal articles or credible academic sources",
          "Official reports, statistics, or case material where relevant",
        ]
      : [
          "References are switched off for this draft.",
          "Use class notes and assignment instructions to support the answer.",
        ],
    openingPreview: `This assignment should be written in a ${tone.toLowerCase()} tone from the ${pointOfView.toLowerCase()} point of view. The response should first clarify the topic, then develop the core arguments with evidence, before closing with a direct conclusion that answers the question.`,
  };
}

function AssignmentInputView({
  usage,
  onAnalyze,
}: {
  usage: number;
  onAnalyze: (analysis: AssignmentAnalysis) => void;
}) {
  const [inputTab, setInputTab] = useState<InputTab>("text");
  const [assignmentText, setAssignmentText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [courseCode, setCourseCode] = useState("");
  const [wordCount, setWordCount] = useState("1500");
  const [tone, setTone] = useState<Tone>("Academic");
  const [detailLevel, setDetailLevel] = useState<DetailLevel>("Moderate");
  const [pointOfView, setPointOfView] = useState<PointOfView>("Third Person");
  const [includeReferences, setIncludeReferences] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const analyzeDisabled =
    isAnalyzing ||
    usage >= MAX_USAGE ||
    (inputTab === "text" && assignmentText.trim().length < MIN_TEXT_CHARS) ||
    (inputTab === "upload" && !uploadedFile);

  const handleFile = (file: File) => {
    if (file.type === "application/pdf" || file.type.startsWith("image/")) {
      setUploadedFile(file);
    }
  };

  const resetWorkspace = () => {
    setAssignmentText("");
    setUploadedFile(null);
    setCourseCode("");
    setWordCount("1500");
    setTone("Academic");
    setDetailLevel("Moderate");
    setPointOfView("Third Person");
    setIncludeReferences(true);
    setShowMoreMenu(false);
  };

  const handleAnalyze = async () => {
    if (analyzeDisabled) return;

    setIsAnalyzing(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    onAnalyze(
      buildAssignmentAnalysis({
        text: assignmentText,
        courseCode,
        wordCount,
        tone,
        detailLevel,
        pointOfView,
        includeReferences,
        fileName: uploadedFile?.name,
      }),
    );
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-4 pb-6 pt-1 sm:space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/student/tools"
          aria-label="Back to tools"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
          >
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
          <div className="relative">
            <button
              type="button"
              aria-label="More options"
              aria-expanded={showMoreMenu}
              onClick={() => setShowMoreMenu((current) => !current)}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition ${
                showMoreMenu
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-[#e2e8f0] bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
              }`}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
            {showMoreMenu ? (
              <div className="absolute right-0 top-12 z-20 w-[210px] overflow-hidden rounded-[16px] border border-[#e2e8f0] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.12)]">
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <History className="h-4 w-4 text-indigo-500" strokeWidth={2} />
                  Analysis history
                </button>
                <button
                  type="button"
                  onClick={resetWorkspace}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-medium text-slate-500 transition hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                  Reset workspace
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <AssignmentAnalyzerHero usage={usage} />

      <div className="space-y-4">
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={1} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                  Enter Your Assignment
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">
                  Paste the question or upload the assignment brief.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 px-4 py-4 sm:px-5">
            <div className="grid grid-cols-2 gap-2 rounded-[18px] bg-slate-100 p-1.5">
              {(
                [
                  { id: "text" as const, label: "Paste Text", icon: PenLine },
                  { id: "upload" as const, label: "Upload File", icon: Upload },
                ] satisfies { id: InputTab; label: string; icon: typeof PenLine }[]
              ).map(({ id, label, icon: Icon }) => {
                const active = inputTab === id;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setInputTab(id)}
                    className={`inline-flex items-center justify-center gap-2 rounded-[14px] px-3 py-3 text-[13px] font-semibold transition sm:text-[14px] ${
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

            {inputTab === "text" ? (
              <div className="rounded-[20px] border border-[#e2e8f0] bg-slate-50 p-3 sm:p-4">
                <textarea
                  value={assignmentText}
                  onChange={(event) =>
                    setAssignmentText(event.target.value.slice(0, MAX_CHARS))
                  }
                  rows={8}
                  placeholder="Paste your assignment question here..."
                  className="min-h-[180px] w-full resize-none bg-transparent text-[14px] leading-7 text-slate-800 outline-none placeholder:text-slate-400 sm:min-h-[210px]"
                />
                <div className="mt-2 flex justify-end text-[12px] text-slate-500">
                  Min {MIN_TEXT_CHARS} · {assignmentText.length.toLocaleString()} /{" "}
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
                  if (file) handleFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-[20px] border border-dashed p-5 text-center transition ${
                  isDragging
                    ? "border-indigo-400 bg-indigo-50"
                    : "border-[#cbd5e1] bg-slate-50"
                }`}
              >
                {uploadedFile ? (
                  <div className="flex items-center gap-3 rounded-[16px] border border-[#e2e8f0] bg-white px-3.5 py-3 text-left">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
                      <FileText className="h-5 w-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-slate-900">
                        {uploadedFile.name}
                      </p>
                      <p className="text-[12px] text-slate-500">
                        {(uploadedFile.size / 1024 / 1024).toFixed(1)} MB ready
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setUploadedFile(null);
                      }}
                      aria-label="Remove file"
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
                    <p className="text-[15px] font-semibold text-slate-900">
                      Upload an assignment brief
                    </p>
                    <p className="mt-2 text-[13px] text-slate-500">
                      PDF, PNG, and JPG files are supported.
                    </p>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files?.[0]) {
                      handleFile(event.target.files[0]);
                    }
                  }}
                />
              </div>
            )}
          </div>
        </section>

        <section className="rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={2} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                  Assignment Details
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">
                  Add the course code and expected word count.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 px-4 py-4 sm:grid-cols-2 sm:px-5">
            <label className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-3.5">
              <span className="mb-2 block text-[12px] font-medium text-slate-500">
                Course Code
              </span>
              <input
                value={courseCode}
                onChange={(event) => setCourseCode(event.target.value)}
                placeholder="e.g. CSC 203"
                className="w-full bg-transparent text-[14px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
              />
            </label>

            <label className="rounded-[16px] border border-[#e2e8f0] bg-slate-50 p-3.5">
              <span className="mb-2 block text-[12px] font-medium text-slate-500">
                Word Count
              </span>
              <div className="flex items-center gap-2">
                <input
                  value={wordCount}
                  onChange={(event) => setWordCount(event.target.value)}
                  placeholder="e.g. 1500"
                  inputMode="numeric"
                  className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
                />
                <span className="text-[12px] font-medium text-slate-500">words</span>
              </div>
            </label>
          </div>
        </section>

        <section className="rounded-[24px] border border-[#e2e8f0] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
          <div className="border-b border-[#e2e8f0] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <StepBadge n={3} />
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                  Writing Preferences
                </h2>
                <p className="mt-1 text-[13px] text-slate-500">
                  Choose how the guidance should be shaped.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 px-4 py-4 sm:px-5">
            {(
              [
                {
                  label: "Tone",
                  value: tone,
                  onChange: (value: string) => setTone(value as Tone),
                  options: ["Academic", "Simple", "Professional"],
                },
                {
                  label: "Detail Level",
                  value: detailLevel,
                  onChange: (value: string) => setDetailLevel(value as DetailLevel),
                  options: ["Brief", "Moderate", "Detailed"],
                },
                {
                  label: "Point of View",
                  value: pointOfView,
                  onChange: (value: string) => setPointOfView(value as PointOfView),
                  options: ["Third Person", "First Person", "Neutral"],
                },
              ] satisfies Array<{
                label: string;
                value: string;
                onChange: (value: string) => void;
                options: string[];
              }>
            ).map((field) => (
              <label
                key={field.label}
                className="grid items-center gap-2 sm:grid-cols-[150px_minmax(0,1fr)]"
              >
                <span className="text-[14px] font-medium text-slate-700">
                  {field.label}
                </span>
                <select
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                  className="h-11 rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3.5 text-[14px] font-semibold text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white"
                >
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <label className="flex items-center justify-between gap-4 rounded-[16px] border border-[#e2e8f0] bg-slate-50 px-3.5 py-3">
              <span className="text-[14px] font-medium text-slate-700">
                Include References
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={includeReferences}
                onClick={() => setIncludeReferences((current) => !current)}
                className={`flex h-7 w-12 items-center rounded-full p-1 transition ${
                  includeReferences ? "bg-indigo-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition ${
                    includeReferences ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </label>
          </div>
        </section>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={analyzeDisabled}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[16px] bg-indigo-600 px-5 py-3.5 text-[15px] font-bold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
          {isAnalyzing ? "Analyzing Assignment..." : "Analyze Assignment"}
        </button>

        <p className="flex items-center justify-center gap-2 text-center text-[12px] font-medium text-slate-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-indigo-500" strokeWidth={2} />
          AI suggestions only. Review your final submission before sending.
        </p>
      </div>
    </div>
  );
}

function AssignmentResultView({
  analysis,
  activeTab,
  onTabChange,
  onBack,
  onReset,
}: {
  analysis: AssignmentAnalysis;
  activeTab: ResultTab;
  onTabChange: (tab: ResultTab) => void;
  onBack: () => void;
  onReset: () => void;
}) {
  const summary = useMemo(
    () => [
      { label: "Course", value: analysis.courseCode },
      { label: "Length", value: analysis.wordCount },
      { label: "Tone", value: analysis.tone },
    ],
    [analysis],
  );

  return (
    <div className="space-y-4 pb-6 pt-1">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to analyzer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="min-w-0 text-center">
          <h1 className="truncate text-[17px] font-bold text-slate-950">
            Assignment Result
          </h1>
          <p className="mt-0.5 max-w-[18rem] truncate text-[12px] text-slate-400">
            {analysis.title}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Bookmark result"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-600"
          >
            <Bookmark className="h-4 w-4" strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label="Share result"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-500 shadow-[0_4px_12px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-600"
          >
            <Share2 className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 rounded-[18px] border border-[#e2e8f0] bg-white p-2 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        {summary.map((item) => (
          <div key={item.label} className="rounded-[13px] bg-slate-50 px-3 py-2.5">
            <p className="text-[11px] font-medium text-slate-400">{item.label}</p>
            <p className="mt-1 truncate text-[13px] font-bold text-slate-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-[#e2e8f0] no-scrollbar">
        {resultTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`shrink-0 border-b-2 px-3 py-3 text-[13px] font-semibold transition sm:px-4 sm:text-[14px] ${
              activeTab === tab.id
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "outline" ? (
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5">
          <div className="mb-4">
            <h2 className="text-[17px] font-bold text-slate-950">
              Assignment Breakdown
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-slate-600">
              Here is a structured outline to help you organize the assignment
              before writing the full content.
            </p>
          </div>

          <div className="space-y-2.5">
            {analysis.sections.map((section, index) => (
              <button
                key={section.title}
                type="button"
                className="flex w-full items-center gap-3 rounded-[14px] border border-transparent bg-[linear-gradient(90deg,#f5f3ff_0%,#f8fafc_100%)] px-3 py-3 text-left transition hover:border-indigo-100"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-violet-100 text-[13px] font-bold text-violet-700">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-slate-900">
                    {section.title}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-slate-500">
                    Suggested share: {section.wordShare}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" strokeWidth={2} />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "structure" ? (
        <section className="space-y-3">
          {analysis.sections.map((section, index) => (
            <div
              key={section.title}
              className="rounded-[20px] border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_14px_rgba(15,23,42,0.05)]"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] bg-indigo-50 text-[13px] font-bold text-indigo-600 ring-1 ring-indigo-100">
                  {index + 1}
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-slate-950">
                    {section.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-6 text-slate-600">
                    {section.purpose}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {activeTab === "keyPoints" ? (
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <ListChecks className="h-5 w-5 text-indigo-600" strokeWidth={2} />
            <h2 className="text-[17px] font-bold text-slate-950">
              How It Should Be Done
            </h2>
          </div>

          <div className="space-y-3">
            {analysis.keyPoints.map((point, index) => (
              <div key={point} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[12px] font-bold text-emerald-600 ring-1 ring-emerald-100">
                  {index + 1}
                </span>
                <p className="text-[14px] leading-6 text-slate-600">{point}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "references" ? (
        <section className="rounded-[24px] border border-[#e2e8f0] bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <BookOpenCheck className="h-5 w-5 text-indigo-600" strokeWidth={2} />
            <h2 className="text-[17px] font-bold text-slate-950">
              Reference Direction
            </h2>
          </div>

          <div className="space-y-2.5">
            {analysis.references.map((reference) => (
              <div
                key={reference}
                className="rounded-[14px] border border-[#e2e8f0] bg-slate-50 px-3.5 py-3 text-[14px] font-medium text-slate-700"
              >
                {reference}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-[22px] border border-[#e2e8f0] bg-white p-4 shadow-[0_4px_14px_rgba(15,23,42,0.05)] sm:p-5">
        <h2 className="text-[16px] font-bold text-slate-950">
          Introduction Preview
        </h2>
        <p className="mt-2 text-[14px] leading-7 text-slate-600">
          {analysis.openingPreview}
        </p>
      </section>

      <div className="rounded-[20px] border border-indigo-100 bg-indigo-50 px-4 py-3">
        <div className="flex items-start gap-3">
          <Lightbulb className="mt-0.5 h-4.5 w-4.5 shrink-0 text-indigo-600" />
          <p className="text-[13px] leading-6 text-indigo-900">
            Tip: Use the outline as your skeleton, then expand each section into
            paragraphs with definitions, evidence, examples, and citations.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] border border-indigo-200 bg-white px-3 py-3 text-[13px] font-semibold text-indigo-600 transition hover:bg-indigo-50 sm:text-[14px]"
        >
          <PenLine className="h-4 w-4" strokeWidth={2} />
          Edit Brief
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-w-0 items-center justify-center gap-2 rounded-[14px] bg-indigo-600 px-3 py-3 text-[13px] font-semibold text-white shadow-[0_12px_24px_rgba(79,70,229,0.24)] transition hover:bg-indigo-700 sm:text-[14px]"
        >
          <Sparkles className="h-4 w-4" strokeWidth={2} />
          New Analysis
        </button>
      </div>
    </div>
  );
}

export function StudentAssignmentAnalyzerWorkspace() {
  const [usage, setUsage] = useState(3);
  const [analysis, setAnalysis] = useState<AssignmentAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("outline");

  const handleAnalyze = (nextAnalysis: AssignmentAnalysis) => {
    setAnalysis(nextAnalysis);
    setActiveTab("outline");
    setUsage((current) => Math.min(current + 1, MAX_USAGE));
  };

  if (analysis) {
    return (
      <AssignmentResultView
        analysis={analysis}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onBack={() => setAnalysis(null)}
        onReset={() => {
          setAnalysis(null);
          setActiveTab("outline");
        }}
      />
    );
  }

  return <AssignmentInputView usage={usage} onAnalyze={handleAnalyze} />;
}
