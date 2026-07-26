"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Download,
  Eye,
  FileArchive,
  FileCode2,
  FileQuestion,
  FileText,
  Layers3,
  MoreHorizontal,
  Presentation,
} from "lucide-react";

import type { StudentDownloadedResource } from "./student-profile-downloads-data";

function getFileTypeMeta(type: StudentDownloadedResource["type"]) {
  switch (type) {
    case "Lecturer Notes":
      return {
        icon: FileText,
        label: "Notes",
        tone: "border-emerald-500/15 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
      };
    case "Student Notes":
      return {
        icon: Layers3,
        label: "Notes",
        tone: "border-sky-500/15 bg-sky-500/10 text-sky-600 dark:text-sky-300",
      };
    case "Past Questions":
      return {
        icon: FileQuestion,
        label: "Past",
        tone: "border-violet-500/15 bg-violet-500/10 text-violet-600 dark:text-violet-300",
      };
    case "PDFs":
      return {
        icon: FileText,
        label: "PDF",
        tone: "border-rose-500/15 bg-rose-500/10 text-rose-600 dark:text-rose-300",
      };
    case "Slides":
      return {
        icon: Presentation,
        label: "Slides",
        tone: "border-cyan-500/15 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300",
      };
    case "Code Template":
      return {
        icon: FileCode2,
        label: "Code",
        tone: "border-amber-500/15 bg-amber-500/10 text-amber-600 dark:text-amber-300",
      };
    case "Cheat Sheet":
      return {
        icon: FileArchive,
        label: "Cheat",
        tone: "border-orange-500/15 bg-orange-500/10 text-orange-600 dark:text-orange-300",
      };
    case "Post":
    default:
      return {
        icon: FileText,
        label: "Post",
        tone: "border-slate-500/15 bg-slate-500/10 text-slate-600 dark:text-slate-300",
      };
  }
}

export function StudentProfileDownloadCard({
  resource,
}: {
  resource: StudentDownloadedResource;
}) {
  const meta = getFileTypeMeta(resource.type);
  const Icon = meta.icon;
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const menuItemClass =
    "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]";

  return (
    <article className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] p-3 transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]">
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

            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={`Open actions for ${resource.title}`}
                onClick={() => setOpen((current) => !current)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)]"
              >
                <MoreHorizontal className="h-4 w-4" strokeWidth={2.2} />
              </button>

              {open ? (
                <div
                  role="menu"
                  className="absolute right-0 top-9 z-40 w-48 rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[var(--student-shadow-lg)]"
                >
                  <Link
                    href={resource.resourceHref}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className={menuItemClass}
                  >
                    <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                    View material
                  </Link>

                  {resource.downloadUrl ? (
                    <a
                      href={resource.downloadUrl}
                      download
                      role="menuitem"
                      onClick={() => setOpen(false)}
                      className={menuItemClass}
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Download again
                    </a>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      disabled
                      className={`${menuItemClass} cursor-not-allowed opacity-45`}
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Download unavailable
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--student-text-muted)]">
            <span className="truncate font-medium">{resource.course}</span>
            <span className="h-1 w-1 rounded-full bg-[var(--student-border-strong)]" />
            <span>{resource.size}</span>
            <span className="h-1 w-1 rounded-full bg-[var(--student-border-strong)]" />
            <span>{resource.downloadedAt}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
