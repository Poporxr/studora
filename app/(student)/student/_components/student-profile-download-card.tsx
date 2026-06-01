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
