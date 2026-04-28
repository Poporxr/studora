import type { AssignmentAnalysis, DetailLevel, PointOfView, Tone } from "./student-assignment-analyzer-types";

export function inferAssignmentTitle(text: string, courseCode: string) {
  const firstLine = text
    .split(/\n+/)
    .map((line) => line.trim())
    .find(Boolean);

  if (firstLine) {
    return firstLine.length > 72 ? `${firstLine.slice(0, 72)}...` : firstLine;
  }

  return courseCode ? `${courseCode.toUpperCase()} Assignment` : "Assignment Brief";
}

export function buildAssignmentAnalysis({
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
