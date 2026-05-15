import {
  Eye,
  FileText,
} from "lucide-react";

import type { StudentCourseResource } from "./student-course-data";
import { StudentResourceQuickActions } from "./student-resource-quick-actions";

const labelStyles: Record<string, string> = {
  "Lecture Note": "bg-violet-50 text-violet-700 dark:bg-violet-500/12 dark:text-violet-300",
  "Lecture Notes": "bg-violet-50 text-violet-700 dark:bg-violet-500/12 dark:text-violet-300",
  "Past Question": "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-300",
  "Past Questions": "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-300",
  "Study Material": "bg-[var(--student-accent-soft)] text-[var(--student-accent)]",
  "Student Note": "bg-sky-50 text-sky-700 dark:bg-sky-500/12 dark:text-sky-300",
  "Student Notes": "bg-sky-50 text-sky-700 dark:bg-sky-500/12 dark:text-sky-300",
};

function getInitials(name: string) {
  return (
    name
      .split(" ")
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "SR"
  );
}

function formatMetric(value: number | undefined, fallback: string) {
  if (typeof value !== "number") return fallback.replace(/\D+/g, "") || "0";

  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(".0", "")}K`;
  }

  return value.toLocaleString();
}

export function StudentCourseResourceCard({
  resource,
}: {
  resource: StudentCourseResource;
}) {
  const labelClass =
    labelStyles[resource.label] ??
    "bg-[var(--student-accent-soft)] text-[var(--student-accent)]";

  return (
    <article className="mb-3 rounded-[22px] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] ring-1 ring-black/5 transition hover:-translate-y-[1px] hover:bg-[var(--student-surface-alt)] dark:ring-white/8">
      <div className="flex items-start gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] bg-red-50 text-red-500 shadow-[0_10px_20px_rgba(239,68,68,0.12)] dark:bg-red-500/10 dark:text-red-300">
          <FileText className="h-6 w-6" strokeWidth={2.2} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-1 text-[14.5px] font-bold leading-tight tracking-tight text-[var(--student-text)]">
                {resource.title}
              </h3>

              <p className="mt-1.5 line-clamp-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
                {resource.description ??
                  "Helpful course material for revision and exam preparation."}
              </p>
            </div>

            <StudentResourceQuickActions
              resourceId={resource.id}
              title={resource.title}
              fileUrl={resource.fileUrl}
              downloadUrl={resource.downloadUrl}
              isBookmarked={resource.isBookmarked}
              buttonClassName="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${labelClass}`}
            >
              {resource.label}
            </span>

            <span className="rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] text-[var(--student-text-soft)]">
              PDF
            </span>

            <span className="rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] text-[var(--student-text-soft)]">
              {resource.size}
            </span>

            <span className="rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] text-[var(--student-text-soft)]">
              {resource.downloads}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#1d9bf0,#111827)] text-[8px] font-semibold text-white">
                {getInitials(resource.author)}
              </span>

              <span className="min-w-0 truncate text-[11.5px] font-medium text-[var(--student-text-muted)]">
                {resource.author}
              </span>

              <span className="text-[var(--student-text-soft)]">/</span>

              <span className="shrink-0 text-[11.5px] text-[var(--student-text-soft)]">
                {resource.addedAt}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <span className="hidden items-center gap-1 rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11.5px] text-[var(--student-text-muted)] min-[380px]:inline-flex">
                <Eye className="h-3.5 w-3.5" strokeWidth={2} />
                {formatMetric(resource.viewCount, "0")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
