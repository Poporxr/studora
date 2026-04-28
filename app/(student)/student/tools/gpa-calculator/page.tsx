import { Bookmark, MoreHorizontal } from "lucide-react";

import { StudentGpaCalculatorWorkspace } from "../../_components/tools/gpa-calculator/student-gpa-calculator-workspace";
import {
  StudentToolIconButton,
  StudentToolShell,
} from "../../_components/tools/shared/student-tool-shell";

export default function GpaCalculatorPage() {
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
      <StudentGpaCalculatorWorkspace />
    </StudentToolShell>
  );
}
