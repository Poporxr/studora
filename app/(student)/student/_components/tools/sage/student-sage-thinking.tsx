"use client";
import { useEffect, useState } from "react";
import type { SageResponseMode } from "@/lib/sage-response-modes";
const THINKING_WORDS = [
  "Studying",
  "Skimming",
  "Cross-referencing",
  "Highlighting",
  "Annotating",
  "Sage-ing",
  "Percolating",
  "Connecting the dots",
  "Flipping pages",
  "Digging through notes",
  "Outlining",
  "Fact-checking",
  "Synthesizing",
  "Starring ideas",
  "Rereading",
  "Underlining",
  "Consulting the syllabus",
  "Chalking it up",
  "Pondering",
  "Revising",
];

const MODE_WORDS: Record<SageResponseMode, string[]> = {
  standard: THINKING_WORDS,
  research: [
    "Searching the web",
    "Checking sources",
    "Comparing references",
    "Reading results",
    "Verifying claims",
    "Building citations",
    "Cross-checking",
    "Scanning fresh context",
  ],
  study: [
    "Structuring the lesson",
    "Building examples",
    "Finding key points",
    "Preparing a walkthrough",
    "Making it learnable",
    "Checking common mistakes",
    "Outlining steps",
    "Turning notes into sense",
  ],
};


export function StudentSageThinking({ mode }: { mode: SageResponseMode }) {
  const [index, setIndex] = useState(0);
  const words = MODE_WORDS[mode];
  useEffect(() => {
    const timer = window.setInterval(() => setIndex(value => (value + 1) % words.length), 1400);
    return () => window.clearInterval(timer);
  }, [words]);
  return <p role="status" className="py-2 text-[13px] font-medium text-slate-500 motion-safe:animate-pulse dark:text-slate-400">{words[index % words.length]}...</p>;
}
