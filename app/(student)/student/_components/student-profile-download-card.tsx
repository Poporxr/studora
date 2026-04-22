import { BadgeCheck, Download, FileArchive, FileCode2, FileQuestion, FileText, Layers3, Presentation } from "lucide-react";

import type { StudentDownloadedResource } from "./student-profile-downloads-data";

function getFileTypeMeta(type: StudentDownloadedResource["type"]) {
  switch (type) {
    case "Lecturer Notes":
      return {
        icon: FileText,
        label: "Notes",
        tone:
          "border-emerald-200/80 bg-[linear-gradient(180deg,#f0fdf4_0%,#dcfce7_100%)] text-emerald-700",
      };
    case "Student Notes":
      return {
        icon: Layers3,
        label: "Notes",
        tone:
          "border-sky-200/80 bg-[linear-gradient(180deg,#eff6ff_0%,#dbeafe_100%)] text-sky-700",
      };
    case "Past Questions":
      return {
        icon: FileQuestion,
        label: "Past",
        tone:
          "border-violet-200/80 bg-[linear-gradient(180deg,#f5f3ff_0%,#ede9fe_100%)] text-violet-700",
      };
    case "PDFs":
      return {
        icon: FileText,
        label: "PDF",
        tone:
          "border-rose-200/80 bg-[linear-gradient(180deg,#fff1f2_0%,#ffe4e6_100%)] text-rose-700",
      };
    case "Slides":
      return {
        icon: Presentation,
        label: "Slides",
        tone:
          "border-cyan-200/80 bg-[linear-gradient(180deg,#ecfeff_0%,#cffafe_100%)] text-cyan-700",
      };
    case "Code Template":
      return {
        icon: FileCode2,
        label: "Code",
        tone:
          "border-amber-200/80 bg-[linear-gradient(180deg,#fffbeb_0%,#fef3c7_100%)] text-amber-700",
      };
    case "Cheat Sheet":
      return {
        icon: FileArchive,
        label: "Cheat",
        tone:
          "border-orange-200/80 bg-[linear-gradient(180deg,#fff7ed_0%,#ffedd5_100%)] text-orange-700",
      };
  }
}

function MetaPill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
      {label}
    </span>
  );
}

export function StudentProfileDownloadCard({
  resource,
}: {
  resource: StudentDownloadedResource;
}) {
  const meta = getFileTypeMeta(resource.type);
  const Icon = meta.icon;

  return (
    <article className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)]">
      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border ${meta.tone}`}
        >
          <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {resource.type}
                </span>
                {resource.verified ? (
                  <span className="inline-flex items-center gap-1 text-[9px] font-medium text-emerald-700/90">
                    <BadgeCheck className="h-3 w-3" strokeWidth={2} />
                    Verified
                  </span>
                ) : null}
              </div>

              <h2 className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-5 tracking-tight text-[var(--student-text)] sm:text-[14px]">
                {resource.title}
              </h2>
            </div>

            <button
              type="button"
              aria-label={`Download ${resource.title}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-accent)] transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2.1} />
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <MetaPill label={resource.course} />
            <MetaPill label={meta.label} />
            <MetaPill label={resource.size} />
            <MetaPill label={resource.downloadedAt} />
          </div>
        </div>
      </div>
    </article>
  );
}
