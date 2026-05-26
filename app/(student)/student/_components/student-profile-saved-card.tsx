import Link from "next/link";
import {
  BadgeCheck,
  ChevronRight,
  FileQuestion,
  FileText,
  Newspaper,
  Paperclip,
  Presentation,
} from "lucide-react";

import type { StudentSavedItem } from "./student-profile-saved-data";

function getSavedKindMeta(kind: StudentSavedItem["kind"]) {
  switch (kind) {
    case "Lecture Notes":
      return {
        icon: FileText,
        label: "Clipped Note",
        tone:
          "border-emerald-200/80 bg-[linear-gradient(180deg,#f0fdf4_0%,#dcfce7_100%)] text-emerald-700",
      };
    case "Past Questions":
      return {
        icon: FileQuestion,
        label: "Clipped Past Qs",
        tone:
          "border-violet-200/80 bg-[linear-gradient(180deg,#f5f3ff_0%,#ede9fe_100%)] text-violet-700",
      };
    case "Slides":
      return {
        icon: Presentation,
        label: "Clipped Slides",
        tone:
          "border-cyan-200/80 bg-[linear-gradient(180deg,#ecfeff_0%,#cffafe_100%)] text-cyan-700",
      };
    case "Blog Article":
      return {
        icon: Newspaper,
        label: "Clipped Read",
        tone:
          "border-amber-200/80 bg-[linear-gradient(180deg,#fffbeb_0%,#fef3c7_100%)] text-amber-700",
      };
  }
}

function SavedMetaPill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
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
      className="group block rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3 shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)]"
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
                <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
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
            <SavedMetaPill label={meta.label} />
            <SavedMetaPill label={item.savedAt} />
            <span className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] text-[var(--student-text-muted)]">
              <Paperclip className="h-3 w-3" strokeWidth={2.1} />
              Clipped
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
