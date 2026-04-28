import { Bookmark, MoreHorizontal } from "lucide-react";

import { StudentFlashcardGeneratorWorkspace } from "../../_components/tools/flashcard-generator/student-flashcard-generator-workspace";
import {
  StudentToolIconButton,
  StudentToolShell,
} from "../../_components/tools/shared/student-tool-shell";

export default function FlashcardGeneratorPage() {
  return (
    <StudentToolShell
      actions={
        <>
          <StudentToolIconButton ariaLabel="Bookmark">
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={2} />
          </StudentToolIconButton>
          <StudentToolIconButton ariaLabel="More options">
            <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
          </StudentToolIconButton>
        </>
      }
    >
      <StudentFlashcardGeneratorWorkspace />
    </StudentToolShell>
  );
}
