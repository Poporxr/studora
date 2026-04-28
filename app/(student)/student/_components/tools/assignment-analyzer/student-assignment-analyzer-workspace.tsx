"use client";

import { useState } from "react";
import { MAX_USAGE } from "./student-assignment-analyzer-constants";
import { AssignmentInputView } from "./student-assignment-analyzer-input-view";
import { AssignmentResultView } from "./student-assignment-analyzer-result-view";
import type { AssignmentAnalysis, ResultTab } from "./student-assignment-analyzer-types";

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
