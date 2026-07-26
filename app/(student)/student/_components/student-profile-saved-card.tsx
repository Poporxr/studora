import Link from "next/link";
import {
  BadgeCheck,
  ChevronRight,
  FileQuestion,
  FileText,
  Newspaper,
  Presentation,
} from "lucide-react";

import type { StudentSavedItem } from "./student-profile-saved-data";

function getSavedKindMeta(kind: StudentSavedItem["kind"]) {
  switch (kind) {
    case "Lecture Notes":
      return {
        icon: FileText,
        label: "Clipped Note",
        tone: "border-emerald-500/15 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
      };
    case "Past Questions":
      return {
        icon: FileQuestion,
        label: "Clipped Past Qs",
        tone: "border-violet-500/15 bg-violet-500/10 text-violet-600 dark:text-violet-300",
      };
    case "Slides":
      return {
        icon: Presentation,
        label: "Clipped Slides",
        tone: "border-cyan-500/15 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300",
      };
    case "Blog Article":
      return {
        icon: Newspaper,
        label: "Clipped Read",
        tone: "border-amber-500/15 bg-amber-500/10 text-amber-600 dark:text-amber-300",
      };
    case "Post":
    default:
      return {
        icon: FileText,
        label: "Clipped Post",
        tone: "border-slate-500/15 bg-slate-500/10 text-slate-600 dark:text-slate-300",
      };
  }
}

function SavedMetaPill({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
      {label}
    </span>
  );
}

export function StudentProfileSavedCard({
  item,
}: {
  item: StudentSavedItem;
}) {
  const meta = getSavedKindMeta(item.kind);
  const Icon = meta.icon;

  return (
    <Link
      href={item.href}
      className="group block rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3 transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
    >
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
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
                  {item.kind}
                </span>
                {item.verified ? (
                  <span className="inline-flex items-center gap-1 text-[9px] font-medium text-emerald-700/90">
                    <BadgeCheck className="h-3 w-3" strokeWidth={2} />
                    Verified
                  </span>
                ) : null}
              </div>

              <h2 className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-5 tracking-tight text-[var(--student-text)] sm:text-[14px]">
                {item.title}
              </h2>
              <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
                {item.note}
              </p>
            </div>

            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-accent)] transition group-hover:border-[var(--student-accent-border)] group-hover:bg-[var(--student-accent-soft)]">
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.4} />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <SavedMetaPill label={item.course} />
            <SavedMetaPill label={item.savedAt} />
          </div>
        </div>
      </div>
    </Link>
  );
}
