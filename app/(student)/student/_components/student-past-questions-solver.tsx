"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  PAST_QUESTIONS_SOLVER_MAX_USAGE,
  PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS,
  type DetectedPastQuestion,
  type PastQuestionsFilter,
  type PastQuestionsSolverTab,
  scanQuestionsFromFile,
  scanQuestionsFromText,
} from "./student-past-questions-solver-data";
import { StudentPastQuestionsSolverInputView } from "./student-past-questions-solver-input-view";

function SolverLazyLoading({ label }: { label: string }) {
  return (
    <div className="space-y-3 pb-4">
      <div className="h-10 w-10 rounded-full border border-[#e2e8f0] bg-white" />
      <div className="rounded-[20px] border border-[#e2e8f0] bg-white p-5 shadow-[0_4px_14px_rgba(15,23,42,0.05)]">
        <div className="h-4 w-32 rounded-full bg-slate-100" />
        <div className="mt-4 h-3 w-full rounded-full bg-slate-100" />
        <div className="mt-2 h-3 w-4/5 rounded-full bg-slate-100" />
        <p className="mt-4 text-[12px] font-medium text-slate-400">{label}</p>
      </div>
    </div>
  );
}

const StudentPastQuestionsSolverResultsView = dynamic(
  () =>
    import("./student-past-questions-solver-results-view").then(
      (module) => module.StudentPastQuestionsSolverResultsView,
    ),
  {
    ssr: false,
    loading: () => <SolverLazyLoading label="Loading scan results..." />,
  },
);

const StudentPastQuestionsSolverObjectiveDetail = dynamic(
  () =>
    import("./student-past-questions-solver-objective-detail").then(
      (module) => module.StudentPastQuestionsSolverObjectiveDetail,
    ),
  {
    ssr: false,
    loading: () => <SolverLazyLoading label="Loading objective question..." />,
  },
);

const StudentPastQuestionsSolverTheoryDetail = dynamic(
  () =>
    import("./student-past-questions-solver-theory-detail").then(
      (module) => module.StudentPastQuestionsSolverTheoryDetail,
    ),
  {
    ssr: false,
    loading: () => <SolverLazyLoading label="Loading theory question..." />,
  },
);

export function StudentPastQuestionsSolver() {
  const [inputTab, setInputTab] = useState<PastQuestionsSolverTab>("question");
  const [resultFilter, setResultFilter] = useState<PastQuestionsFilter>("all");
  const [courseCode, setCourseCode] = useState("");
  const [examYear, setExamYear] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [detectedQuestions, setDetectedQuestions] = useState<
    DetectedPastQuestion[] | null
  >(null);
  const [selectedQuestion, setSelectedQuestion] =
    useState<DetectedPastQuestion | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [usage, setUsage] = useState(2);
  const [isDragging, setIsDragging] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const objectiveCount =
    detectedQuestions?.filter((question) => question.type === "objective")
      .length ?? 0;
  const theoryCount =
    detectedQuestions?.filter((question) => question.type === "theory").length ??
    0;
  const totalCount = detectedQuestions?.length ?? 0;

  const filteredQuestions = useMemo(() => {
    if (!detectedQuestions) return [];
    if (resultFilter === "all") return detectedQuestions;

    return detectedQuestions.filter((question) => question.type === resultFilter);
  }, [detectedQuestions, resultFilter]);

  const sourceName =
    inputTab === "upload"
      ? (uploadedFile?.name ?? "Uploaded past question")
      : `${courseCode.trim() || "Pasted"} ${
          examYear.trim() || "Question"
        }`.trim();

  useEffect(() => {
    const hidden = Boolean(detectedQuestions || selectedQuestion);
    window.dispatchEvent(
      new CustomEvent("student-mobile-nav-visibility", {
        detail: { hidden },
      }),
    );

    return () => {
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", {
          detail: { hidden: false },
        }),
      );
    };
  }, [detectedQuestions, selectedQuestion]);

  const resetWorkspace = () => {
    setCourseCode("");
    setExamYear("");
    setQuestionText("");
    setUploadedFile(null);
    setDetectedQuestions(null);
    setSelectedQuestion(null);
    setResultFilter("all");
    setShowMoreMenu(false);
  };

  const handleInputTabChange = (tab: PastQuestionsSolverTab) => {
    setInputTab(tab);
    setDetectedQuestions(null);
    setSelectedQuestion(null);
  };

  const handleFile = (file: File) => {
    if (file.type === "application/pdf" || file.type.startsWith("image/")) {
      setUploadedFile(file);
      setDetectedQuestions(null);
      setSelectedQuestion(null);
    }
  };

  const handleScan = async () => {
    if (usage >= PAST_QUESTIONS_SOLVER_MAX_USAGE) return;
    if (
      inputTab === "question" &&
      questionText.trim().length < PAST_QUESTIONS_SOLVER_MIN_TEXT_CHARS
    ) {
      return;
    }
    if (inputTab === "upload" && !uploadedFile) return;

    setIsScanning(true);
    await new Promise((resolve) => setTimeout(resolve, 1400));

    const questions =
      inputTab === "question"
        ? scanQuestionsFromText(questionText)
        : scanQuestionsFromFile(uploadedFile?.name ?? "");

    setDetectedQuestions(questions);
    setSelectedQuestion(null);
    setResultFilter("all");
    setUsage((currentUsage) => currentUsage + 1);
    setIsScanning(false);
  };

  const goToRelativeQuestion = (direction: "previous" | "next") => {
    if (!selectedQuestion || !detectedQuestions?.length) return;

    const currentIndex = detectedQuestions.findIndex(
      (question) => question.id === selectedQuestion.id,
    );
    const offset = direction === "next" ? 1 : -1;
    const nextIndex =
      (currentIndex + offset + detectedQuestions.length) %
      detectedQuestions.length;

    setSelectedQuestion(detectedQuestions[nextIndex]);
  };

  if (selectedQuestion) {
    const detailProps = {
      question: selectedQuestion,
      onBack: () => setSelectedQuestion(null),
      onNext: () => goToRelativeQuestion("next"),
      onPrevious: () => goToRelativeQuestion("previous"),
    };

    return selectedQuestion.type === "objective" ? (
      <StudentPastQuestionsSolverObjectiveDetail {...detailProps} />
    ) : (
      <StudentPastQuestionsSolverTheoryDetail {...detailProps} />
    );
  }

  if (detectedQuestions) {
    return (
      <StudentPastQuestionsSolverResultsView
        sourceName={sourceName}
        totalCount={totalCount}
        objectiveCount={objectiveCount}
        theoryCount={theoryCount}
        resultFilter={resultFilter}
        filteredQuestions={filteredQuestions}
        inputSourceLabel={inputTab === "upload" ? "PDF or image" : "pasted text"}
        onBack={() => {
          setDetectedQuestions(null);
          setResultFilter("all");
        }}
        onReset={resetWorkspace}
        onFilterChange={setResultFilter}
        onQuestionOpen={setSelectedQuestion}
      />
    );
  }

  return (
    <StudentPastQuestionsSolverInputView
      inputTab={inputTab}
      courseCode={courseCode}
      examYear={examYear}
      questionText={questionText}
      uploadedFile={uploadedFile}
      usage={usage}
      isDragging={isDragging}
      isScanning={isScanning}
      showMoreMenu={showMoreMenu}
      fileInputRef={fileInputRef}
      onInputTabChange={handleInputTabChange}
      onCourseCodeChange={setCourseCode}
      onExamYearChange={setExamYear}
      onQuestionTextChange={setQuestionText}
      onFileChange={handleFile}
      onUploadedFileClear={() => {
        setUploadedFile(null);
        setDetectedQuestions(null);
      }}
      onDraggingChange={setIsDragging}
      onMoreMenuToggle={() => setShowMoreMenu((value) => !value)}
      onReset={resetWorkspace}
      onScan={handleScan}
    />
  );
}
