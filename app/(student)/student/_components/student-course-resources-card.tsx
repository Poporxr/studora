import { BadgeCheck, Download, MoreVertical } from "lucide-react";

import type {
  StudentCourseLibraryResource,
  StudentCourseResourceType,
} from "./student-course-resources-data";

function ResourceTypeBadge({ type }: { type: StudentCourseResourceType }) {
  const styles: Record<StudentCourseResourceType, string> = {
    "Lecturer Notes":
      "bg-emerald-500/10 text-emerald-700 ring-emerald-500/15",
    "Student Notes":
      "bg-sky-500/10 text-sky-700 ring-sky-500/15",
    "Past Questions":
      "bg-violet-500/10 text-violet-700 ring-violet-500/15",
    PDFs: "bg-rose-500/10 text-rose-700 ring-rose-500/15",
    Slides: "bg-cyan-500/10 text-cyan-700 ring-cyan-500/15",
    "Code Template":
      "bg-amber-500/10 text-amber-700 ring-amber-500/15",
    "Cheat Sheet":
      "bg-orange-500/10 text-orange-700 ring-orange-500/15",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] ring-1 ${styles[type]}`}
    >
      {type}
    </span>
  );
}

function ResourceThumb({ type }: { type: StudentCourseResourceType }) {
  const meta: Record<
    StudentCourseResourceType,
    { label: string; tint: string; footer: string; line: string }
  > = {
    "Lecturer Notes": {
      label: "NOTE",
      tint: "bg-emerald-500/10",
      footer: "bg-emerald-600 text-white",
      line: "bg-emerald-300",
    },
    "Student Notes": {
      label: "NOTE",
      tint: "bg-sky-500/10",
      footer: "bg-sky-600 text-white",
      line: "bg-sky-300",
    },
    "Past Questions": {
      label: "PAST",
      tint: "bg-violet-500/10",
      footer: "bg-violet-600 text-white",
      line: "bg-violet-300",
    },
    PDFs: {
      label: "PDF",
      tint: "bg-rose-500/10",
      footer: "bg-rose-600 text-white",
      line: "bg-rose-300",
    },
    Slides: {
      label: "SLIDE",
      tint: "bg-cyan-500/10",
      footer: "bg-cyan-600 text-white",
      line: "bg-cyan-300",
    },
    "Code Template": {
      label: "CODE",
      tint: "bg-amber-500/10",
      footer: "bg-amber-600 text-white",
      line: "bg-amber-300",
    },
    "Cheat Sheet": {
      label: "CHEAT",
      tint: "bg-orange-500/10",
      footer: "bg-orange-600 text-white",
      line: "bg-orange-300",
    },
  };

  const item = meta[type];

  return (
    <div
      className={`flex h-[64px] w-[52px] shrink-0 flex-col overflow-hidden rounded-[14px] border border-[var(--student-border)] ${item.tint}`}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-2">
        <div className={`h-[3px] w-7 rounded-full ${item.line}`} />
        <div className={`h-[3px] w-6 rounded-full ${item.line}`} />
        <div className={`h-[3px] w-5 rounded-full ${item.line}`} />
        <div className={`h-[3px] w-6 rounded-full ${item.line}`} />
      </div>
      <div
        className={`py-[3px] text-center text-[8px] font-bold tracking-[0.12em] ${item.footer}`}
      >
        {item.label}
      </div>
    </div>
  );
}

export function StudentCourseResourcesCard({
  resource,
}: {
  resource: StudentCourseLibraryResource;
}) {
  return (
    <article className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)]">
      <ResourceThumb type={resource.type} />

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <ResourceTypeBadge type={resource.type} />

          {resource.verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-500/15">
              <BadgeCheck className="h-3 w-3" strokeWidth={2} />
              Verified
            </span>
          ) : null}
        </div>

        <h3 className="line-clamp-1 text-[14px] font-medium leading-snug text-[var(--student-text)]">
          {resource.title}
        </h3>

        <p className="mt-1 text-[12px] text-[var(--student-text-muted)]">
          {resource.author} · {resource.uploadedAt}
        </p>

        <p className="mt-0.5 text-[12px] text-[var(--student-text-muted)]">
          {resource.downloads} · {resource.size}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-center gap-2">
        <button
          type="button"
          aria-label={`Download ${resource.title}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
        >
          <Download className="h-4 w-4" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          aria-label="More options"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface)]"
        >
          <MoreVertical className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
    </article>
  );
}
