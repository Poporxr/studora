import { Drone, Eye, FileText } from "lucide-react";
import Link from "next/link";

import type { StudentCourseResource } from "./student-course-data";
import { ExpandableDescription } from "./expandable-description";
import { StudentResourceQuickActions } from "./student-resource-quick-actions";
import { StudentDocumentThumbnail } from "./student-document-thumbnail";

const LABEL_STYLES: Record<
  string,
  { bar: string; chip: string; text: string }
> = {
  "Lecture Note": {
    bar: "bg-violet-400",
    chip: "border border-violet-500/20 bg-violet-500/[0.1]",
    text: "text-violet-400",
  },
  "Lecture Notes": {
    bar: "bg-violet-400",
    chip: "border border-violet-500/20 bg-violet-500/[0.1]",
    text: "text-violet-400",
  },
  "Past Question": {
    bar: "bg-emerald-400",
    chip: "border border-emerald-500/20 bg-emerald-500/[0.1]",
    text: "text-emerald-400",
  },
  "Past Questions": {
    bar: "bg-emerald-400",
    chip: "border border-emerald-500/20 bg-emerald-500/[0.1]",
    text: "text-emerald-400",
  },
  "Study Material": {
    bar: "bg-amber-400",
    chip: "border border-amber-500/20 bg-amber-500/[0.1]",
    text: "text-amber-400",
  },
  "Student Note": {
    bar: "bg-sky-400",
    chip: "border border-sky-500/20 bg-sky-500/[0.1]",
    text: "text-sky-400",
  },
  "Student Notes": {
    bar: "bg-sky-400",
    chip: "border border-sky-500/20 bg-sky-500/[0.1]",
    text: "text-sky-400",
  },
};

const DEFAULT_STYLE = {
  bar: "bg-rose-400",
  chip: "border border-rose-500/20 bg-rose-500/[0.1]",
  text: "text-rose-400",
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
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(".0", "")}k`;
  return value.toLocaleString();
}

export function StudentCourseResourceCard({
  resource,
}: {
  resource: StudentCourseResource;
}) {
  const style = LABEL_STYLES[resource.label] ?? DEFAULT_STYLE;

  return (
    <article className="group relative rounded-xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none dark:hover:border-white/[0.13] dark:hover:bg-[#1c1c20]">
      <div className="flex flex-col p-3">
        <StudentDocumentThumbnail
          fileUrl={resource.href} // Adjust if actual file url is different
          thumbnailUrl={undefined}
          fileType={resource.label}
          title={resource.title}
          fileSize={undefined} // Adjust if available
          pages={undefined} // Adjust if available
          variant="course"
          previewHeight={110}
        />

        <div className="mt-3 min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1.5">
            <h3 className="line-clamp-1 text-[13px] font-semibold leading-snug tracking-tight text-slate-950 dark:text-white">
              {resource.title}
            </h3>

            <StudentResourceQuickActions
              resourceId={resource.id}
              title={resource.title}
              fileUrl={resource.fileUrl}
              downloadUrl={resource.downloadUrl}
              isBookmarked={resource.isBookmarked}
              buttonClassName="inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-white/30 dark:hover:bg-white/[0.08] dark:hover:text-white/70"
            />
          </div>

          <ExpandableDescription
            text={resource.description ?? "Helpful course material for revision and exam prep."}
            className="mt-0.5 text-[11.5px] leading-[1.45] text-slate-500 dark:text-white/45"
          />

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {/* Category label */}
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${style.chip} ${style.text}`}
            >
              <span className={`h-1 w-1 shrink-0 rounded-full ${style.bar}`} aria-hidden />
              {resource.label}
            </span>

            {/* Type + size tags */}
            {["pdf", resource.size].map((value) => (
              <span
                key={value}
                className="rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-400 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/30"
              >
                {value}
              </span>
            ))}

            {/* Ask Sage action tag */}
            <Link
              href={`/student/sage?resourceId=${encodeURIComponent(resource.id)}`}
              className="inline-flex items-center gap-1 rounded-md border border-violet-500/20 bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold text-violet-500 transition hover:bg-violet-500/20"
            >
              <Drone className="h-3 w-3" />
              Ask Sage
            </Link>
          </div>

          {/* Author + date + views */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={`flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${avatarGradient(resource.author)} text-[7.5px] font-bold text-white`}
              >
                {getInitials(resource.author)}
              </span>
              <span className="min-w-0 truncate text-[11px] font-medium text-slate-500 dark:text-white/45">
                {resource.author}
              </span>
              <span className="text-[10px] text-slate-300 dark:text-white/15">/</span>
              <span className="shrink-0 text-[11px] text-slate-400 dark:text-white/30">
                {resource.addedAt}
              </span>
            </div>

            <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400 dark:text-white/30">
              <Eye className="h-3 w-3" strokeWidth={2} />
              {formatMetric(resource.viewCount)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
