"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { StudentAssignmentHistoryItem } from "@/lib/student-assignment-history";
import type { ResultTab } from "./student-assignment-analyzer-types";
import { AssignmentResultView } from "./student-assignment-analyzer-result-view";

export function StudentAssignmentAnalyzerHistoryDetail({
  analysis,
}: {
  analysis: StudentAssignmentHistoryItem;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ResultTab>("outline");

  return (
    <AssignmentResultView
      analysis={analysis}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onBack={() => router.push("/student/tools/assignment-analyzer/history")}
      onReset={() => router.push("/student/tools/assignment-analyzer")}
    />
  );
}
