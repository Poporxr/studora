import Link from "next/link";
import { ArrowLeft, Bookmark, MoreHorizontal } from "lucide-react";

import { StudentFlashcardGeneratorWorkspace } from "../../_components/student-flashcard-generator-workspace";

export default function FlashcardGeneratorPage() {
  return (
    <div className="space-y-4 pb-6 pt-1">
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
          <button
            type="button"
            aria-label="More options"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
          >
            <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        </div>
      </div>

      <StudentFlashcardGeneratorWorkspace />
    </div>
  );
}
