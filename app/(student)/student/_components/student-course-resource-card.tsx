import { Eye, FileText } from "lucide-react";

import type { StudentCourseResource } from "./student-course-data";
import { ExpandableDescription } from "./expandable-description";
import { StudentResourceQuickActions } from "./student-resource-quick-actions";

const LABEL_STYLES: Record<
  string,
  { bar: string; chip: string; text: string }
> = {
  "Lecture Note": {
    bar: "bg-violet-400",
    chip: "bg-violet-50 dark:bg-violet-900/30",
    text: "text-violet-700 dark:text-violet-300",
  },
  "Lecture Notes": {
    bar: "bg-violet-400",
    chip: "bg-violet-50 dark:bg-violet-900/30",
    text: "text-violet-700 dark:text-violet-300",
  },
  "Past Question": {
    bar: "bg-emerald-400",
    chip: "bg-emerald-50 dark:bg-emerald-900/30",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  "Past Questions": {
    bar: "bg-emerald-400",
    chip: "bg-emerald-50 dark:bg-emerald-900/30",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  "Study Material": {
    bar: "bg-amber-400",
    chip: "bg-amber-50 dark:bg-amber-900/30",
    text: "text-amber-700 dark:text-amber-300",
  },
  "Student Note": {
    bar: "bg-sky-400",
    chip: "bg-sky-50 dark:bg-sky-900/30",
    text: "text-sky-700 dark:text-sky-300",
  },
  "Student Notes": {
    bar: "bg-sky-400",
    chip: "bg-sky-50 dark:bg-sky-900/30",
    text: "text-sky-700 dark:text-sky-300",
  },
};

const DEFAULT_STYLE = {
  bar: "bg-rose-400",
  chip: "bg-rose-50 dark:bg-rose-900/30",
  text: "text-rose-700 dark:text-rose-300",
};

const GRADIENTS = [
  "from-violet-500 to-purple-600",
  "from-emerald-500 to-teal-600",
  "from-rose-500 to-pink-600",
  "from-amber-500 to-orange-500",
  "from-sky-500 to-blue-600",
];

function avatarGradient(name: string) {
  return GRADIENTS[name.charCodeAt(0) % GRADIENTS.length];
}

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

function formatMetric(value: number | undefined) {
  if (typeof value !== "number") return "0";
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(".0", "")}k`;
  }

  return value.toLocaleString();
}

export function StudentCourseResourceCard({
  resource,
}: {
  resource: StudentCourseResource;
}) {
  const style = LABEL_STYLES[resource.label] ?? DEFAULT_STYLE;

  return (
    <article className="group relative rounded-xl border border-neutral-100 bg-white transition-all duration-200 hover:z-10 hover:border-neutral-200 hover:shadow-sm dark:border-white/8 dark:bg-[#1A1A19] dark:hover:border-white/12">
      <div className="flex items-start gap-3 px-3.5 py-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-100 bg-red-50 dark:border-red-900/30 dark:bg-red-900/15">
          <FileText
            className="h-4 w-4 text-red-500 dark:text-red-400"
            strokeWidth={2.2}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1.5">
            <h3 className="line-clamp-1 text-[13px] font-bold leading-snug tracking-tight text-neutral-900 dark:text-neutral-50">
              {resource.title}
            </h3>

            <StudentResourceQuickActions
              resourceId={resource.id}
              title={resource.title}
              fileUrl={resource.fileUrl}
              downloadUrl={resource.downloadUrl}
              isBookmarked={resource.isBookmarked}
              buttonClassName="inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-white/10 dark:hover:text-neutral-200"
            />
          </div>

          <ExpandableDescription
            text={
              resource.description ??
              "Helpful course material for revision and exam prep."
            }
            className="mt-0.5 text-[11.5px] leading-[1.45] text-neutral-500 dark:text-neutral-400"
          />

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.1em] ${style.chip} ${style.text}`}
            >
              <span
                className={`h-1 w-1 shrink-0 rounded-full ${style.bar}`}
                aria-hidden
              />
              {resource.label}
            </span>

            {["pdf", resource.size].map((value) => (
              <span
                key={value}
                className="rounded-full border border-neutral-100 bg-neutral-50 px-2 py-0.5 text-[11px] text-neutral-400 dark:border-white/8 dark:bg-white/4 dark:text-neutral-500"
              >
                {value}
              </span>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${avatarGradient(resource.author)} text-[8px] font-bold text-white`}
              >
                {getInitials(resource.author)}
              </span>
              <span className="min-w-0 truncate text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {resource.author}
              </span>
              <span className="text-[10px] text-neutral-200 dark:text-neutral-700">
                /
              </span>
              <span className="shrink-0 text-[11px] text-neutral-400 dark:text-neutral-500">
                {resource.addedAt}
              </span>
            </div>

            <span className="flex shrink-0 items-center gap-1 text-[11px] text-neutral-400 dark:text-neutral-500">
              <Eye className="h-3 w-3" strokeWidth={2} />
              {formatMetric(resource.viewCount)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
