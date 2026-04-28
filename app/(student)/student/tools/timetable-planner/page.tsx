import { Bookmark, MoreHorizontal } from "lucide-react";

import { StudentTimetablePlannerWorkspace } from "../../_components/tools/timetable-planner/student-timetable-planner-workspace";
import {
  StudentToolIconButton,
  StudentToolShell,
} from "../../_components/tools/shared/student-tool-shell";

export default function TimetablePlannerPage() {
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
      <StudentTimetablePlannerWorkspace />
    </StudentToolShell>
  );
}
