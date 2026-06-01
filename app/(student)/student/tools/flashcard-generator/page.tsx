import { StudentFlashcardGeneratorWorkspace } from "../../_components/tools/flashcard-generator/student-flashcard-generator-workspace";
import { StudentToolShell } from "../../_components/tools/shared/student-tool-shell";

export default function FlashcardGeneratorPage() {
  return (
    <StudentToolShell hideHeader>
      <StudentFlashcardGeneratorWorkspace />
    </StudentToolShell>
  );
}
