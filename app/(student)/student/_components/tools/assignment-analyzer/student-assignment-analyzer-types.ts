export type InputTab = "text" | "upload";
export type ResultTab = "outline" | "structure" | "keyPoints" | "references";
export type Tone = "Academic" | "Simple" | "Professional";
export type DetailLevel = "Brief" | "Moderate" | "Detailed";
export type PointOfView = "Third Person" | "First Person" | "Neutral";

export type AssignmentAnalysis = {
  sessionId?: string;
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
  feedback?: string;
  strengths?: string[];
  improvements?: string[];
  estimatedGrade?: string;
  questionAnalyses?: Array<{
    label: string;
    focus: string;
    approach: string;
    watchOut: string;
  }>;
};
