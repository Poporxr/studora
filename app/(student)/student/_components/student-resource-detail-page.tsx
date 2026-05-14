"use client";

import {
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Download,
  Expand,
  Eye,
  File,
  Folder,
  Heart,
  Minus,
  RotateCcw,
  Share2,
  Tag,
  UserRound,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Document, Page as PdfPage, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

import { StudentBackButton } from "./student-back-button";
import { StudentResourceQuickActions } from "./student-resource-quick-actions";
import type {
  StudentResourceDetail,
  StudentResourceDetailRelated,
} from "./student-resource-detail-data";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "react-pdf/node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

function IconButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] ring-1 ring-black/5 transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] dark:ring-white/8"
    >
      {children}
    </button>
  );
}

function ResourceFileIcon({
  fileType,
  compact = false,
}: {
  fileType: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex shrink-0 flex-col overflow-hidden rounded-[14px] border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] ${
        compact ? "h-[58px] w-[48px]" : "h-[84px] w-[68px]"
      }`}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-2">
        <div className="h-[3px] w-8 rounded-full bg-[var(--student-accent)]/35" />
        <div className="h-[3px] w-7 rounded-full bg-[var(--student-accent)]/25" />
        <div className="h-[3px] w-6 rounded-full bg-[var(--student-accent)]/25" />
      </div>
      <div className="truncate bg-[var(--student-accent)] px-1 py-1 text-center text-[9px] font-bold tracking-[0.08em] text-white">
        {fileType}
      </div>
    </div>
  );
}

function PrimaryAction({
  children,
  href,
  variant = "primary",
}: {
  children: React.ReactNode;
  href?: string;
  variant?: "primary" | "secondary";
}) {
  const className =
    variant === "primary"
      ? "inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-[12px] bg-[var(--student-accent)] px-4 text-[13px] font-semibold text-white shadow-[0_14px_30px_rgba(29,155,240,0.2)] transition hover:bg-[var(--student-accent-strong)]"
      : "inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 text-[13px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]";

  if (href) {
    return (
      <a href={href} className={className} download={variant === "primary"}>
        {children}
      </a>
    );
  }

  return (
    <button type="button" className={className}>
      {children}
    </button>
  );
}

function ResourceProfileSummary({
  resource,
}: {
  resource: StudentResourceDetail;
}) {
  const initials = resource.author
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-[20px] bg-[var(--student-surface)] p-3 shadow-[var(--student-shadow)] ring-1 ring-black/5 sm:bg-transparent sm:p-0 sm:shadow-none sm:ring-0 dark:ring-white/8">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-[13px] font-bold text-white shadow-[0_10px_24px_rgba(29,155,240,0.22)] ring-2 ring-[var(--student-surface)]">
          {initials || "SL"}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-[var(--student-text)] sm:text-[13px]">
            {resource.author}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[var(--student-text-muted)]">
            <span className="sm:hidden">
              Uploaded on {resource.uploadedDate}
            </span>
            <span className="hidden sm:inline">Uploaded {resource.uploadedAt}</span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--student-surface-alt)] px-3 py-1.5 text-[12px] font-semibold text-[var(--student-text)] ring-1 ring-black/5 sm:rounded-[7px] sm:px-2 sm:py-1 sm:text-[11px] sm:font-normal sm:text-[var(--student-text-muted)] dark:ring-white/8">
          <Download
            className="h-3.5 w-3.5 text-[var(--student-accent)] sm:hidden"
            strokeWidth={2.2}
          />
          {resource.downloads}
        </span>
        <span className="hidden rounded-[7px] bg-[var(--student-surface-alt)] px-2 py-1 text-[11px] text-[var(--student-text-muted)] ring-1 ring-black/5 dark:ring-white/8 sm:inline-flex">
          {resource.views}
        </span>
        <span className="hidden rounded-[7px] bg-[var(--student-surface-alt)] px-2 py-1 text-[11px] text-[var(--student-text-muted)] ring-1 ring-black/5 dark:ring-white/8 sm:inline-flex">
          {resource.fileSize}
        </span>
      </div>
    </div>
  );
}

function PdfPreviewCard({ resource }: { resource: StudentResourceDetail }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(720);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setContainerWidth(Math.max(280, Math.floor(entry.contentRect.width)));
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const previewWidth = Math.max(
    240,
    Math.min(containerWidth - 24, 1040) * scale,
  );
  const canPreviewPdf =
    resource.fileUrl && resource.fileType.toLowerCase().includes("pdf");

  return (
    <section className="rounded-[24px] bg-[var(--student-surface)] p-3.5 shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8">
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
          Preview
        </h2>
        <p className="text-[12px] font-medium text-[var(--student-text-muted)]">
          Page {pageNumber} of {pageCount || 1}
        </p>
      </div>

      {canPreviewPdf ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="inline-flex min-w-0 items-center gap-1 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-1">
            <button
              type="button"
              onClick={() => setPageNumber((current) => Math.max(1, current - 1))}
              disabled={pageNumber <= 1}
              aria-label="Previous PDF page"
              className="inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Prev
            </button>
            <span className="min-w-14 text-center text-[12px] font-semibold text-[var(--student-text-muted)]">
              {pageNumber}/{pageCount || 1}
            </span>
            <button
              type="button"
              onClick={() =>
                setPageNumber((current) =>
                  pageCount ? Math.min(pageCount, current + 1) : current,
                )
              }
              disabled={!pageCount || pageNumber >= pageCount}
              aria-label="Next PDF page"
              className="inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] p-1">
            <button
              type="button"
              onClick={() => setScale((current) => Math.max(0.7, current - 0.1))}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface)]"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
            <span className="min-w-12 text-center text-[12px] font-semibold text-[var(--student-text-muted)]">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((current) => Math.min(1.6, current + 0.1))}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text)] transition hover:bg-[var(--student-surface)]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => setScale(1)}
              aria-label="Reset zoom"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface)] hover:text-[var(--student-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      ) : null}

      <div
        ref={containerRef}
        className="overflow-x-auto overflow-y-hidden rounded-[18px] bg-[var(--student-surface-alt)] p-2 ring-1 ring-black/5 dark:ring-white/8"
      >
        {canPreviewPdf ? (
          <Document
            file={resource.fileUrl}
            loading={
              <div className="flex min-h-[300px] items-center justify-center text-[13px] text-[var(--student-text-muted)]">
                Loading PDF preview...
              </div>
            }
            error={
              <div className="flex min-h-[300px] items-center justify-center px-5 text-center text-[13px] text-[var(--student-text-muted)]">
                PDF preview is unavailable for this resource.
              </div>
            }
            onLoadSuccess={({ numPages }) => {
              setPageCount(numPages);
              setPageNumber((current) => Math.min(current, numPages));
            }}
          >
            <div className="mx-auto w-fit overflow-hidden rounded-[10px] bg-[var(--student-surface)]">
              <PdfPage
                pageNumber={pageNumber}
                width={previewWidth}
                renderAnnotationLayer
                renderTextLayer
              />
            </div>
          </Document>
        ) : (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 px-5 text-center">
            <ResourceFileIcon fileType={resource.fileType} />
            <p className="max-w-sm text-[13px] leading-6 text-[var(--student-text-muted)]">
              Inline preview is available for PDFs. Use the action buttons to
              open or download this file.
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3 px-1">
        <div className="h-1.5 w-full rounded-full bg-[var(--student-surface-alt)]">
          <div className="h-full w-[12%] rounded-full bg-[var(--student-accent)]" />
        </div>
        {resource.fileUrl ? (
          <a
            href={resource.fileUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Expand resource preview"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
          >
            <Expand className="h-4 w-4" strokeWidth={2.2} />
          </a>
        ) : null}
      </div>
    </section>
  );
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Folder;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <Icon
        className="h-4 w-4 shrink-0 text-[var(--student-accent)]"
        strokeWidth={2.2}
      />
      <span className="min-w-0 flex-1 text-[12px] text-[var(--student-text-muted)]">
        {label}
      </span>
      <div className="flex min-w-0 items-center gap-1.5 text-right text-[12px] font-medium text-[var(--student-text)]">
        {children}
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--student-text-soft)]" />
      </div>
    </div>
  );
}

function DetailsCard({ resource }: { resource: StudentResourceDetail }) {
  return (
    <section className="rounded-[24px] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8">
      <DetailRow icon={Folder} label="Course">
        {resource.courseHref ? (
          <Link
            href={resource.courseHref}
            title={resource.course}
            className="max-w-[13rem] truncate text-[var(--student-accent)]"
          >
            {resource.courseCode ?? resource.course}
          </Link>
        ) : (
          <span title={resource.course} className="max-w-[13rem] truncate">
            {resource.courseCode ?? resource.course}
          </span>
        )}
      </DetailRow>
      <DetailRow icon={UserRound} label="Uploaded by">
        <span className="truncate">{resource.author}</span>
      </DetailRow>
      <DetailRow icon={CalendarDays} label="Uploaded on">
        <span>{resource.uploadedDate}</span>
      </DetailRow>
      <DetailRow icon={Tag} label="Tags">
        <div className="flex min-w-0 flex-wrap justify-end gap-1.5">
          {(resource.tags.length > 0 ? resource.tags : [resource.category]).map(
            (tag) => (
              <span
                key={tag}
                className="rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[10px] text-[var(--student-text-muted)] ring-1 ring-black/5 dark:ring-white/8"
              >
                {tag}
              </span>
            ),
          )}
        </div>
      </DetailRow>
    </section>
  );
}

function RelatedResourceCard({
  resource,
}: {
  resource: StudentResourceDetailRelated;
}) {
  return (
    <article className="relative rounded-[20px] bg-[var(--student-surface)] p-3.5 pr-12 shadow-[var(--student-shadow)] ring-1 ring-black/5 transition hover:bg-[var(--student-surface-alt)] dark:ring-white/8">
      <Link
        href={`/student/resource/${resource.id}`}
        className="flex min-w-0 items-center gap-3"
      >
        <ResourceFileIcon fileType="FILE" compact />
        <div className="min-w-0 flex-1">
          <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--student-accent)]">
            {resource.category}
          </span>
          <h3 className="mt-1.5 line-clamp-1 text-[13px] font-semibold text-[var(--student-text)]">
            {resource.title}
          </h3>
          <p className="mt-1 text-[11px] text-[var(--student-text-muted)]">
            {resource.author} / {resource.size}
          </p>
        </div>
      </Link>
      <div className="absolute right-3 top-3">
        <StudentResourceQuickActions
          resourceId={resource.id}
          title={resource.title}
          fileUrl={resource.fileUrl}
          buttonClassName="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] ring-1 ring-black/5 transition hover:bg-[var(--student-surface)] dark:ring-white/8"
        />
      </div>
    </article>
  );
}

export function StudentResourceDetailPage({
  resource,
}: {
  resource: StudentResourceDetail;
}) {
  async function handleShare() {
    if (navigator.share) {
      await navigator.share({
        title: resource.title,
        url: window.location.href,
      });
      return;
    }

    await navigator.clipboard.writeText(window.location.href);
  }

  return (
    <div className="space-y-5 pb-8 pt-1">
      <header className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <StudentBackButton
            fallbackHref={resource.courseHref ?? "/student/courses"}
            label="Go back"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] ring-1 ring-black/5 transition hover:bg-[var(--student-surface-alt)] dark:ring-white/8"
          />

          <div className="flex items-center gap-2">
            <IconButton label="Share resource" onClick={handleShare}>
              <Share2 className="h-4 w-4" strokeWidth={2} />
            </IconButton>
            <StudentResourceQuickActions
              resourceId={resource.id}
              title={resource.title}
              fileUrl={resource.fileUrl}
              isBookmarked={resource.isBookmarked}
              buttonClassName="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] ring-1 ring-black/5 transition hover:bg-[var(--student-surface-alt)] dark:ring-white/8"
            />
          </div>
        </div>

        <section className="sm:rounded-[26px] sm:bg-[linear-gradient(180deg,var(--student-surface)_0%,var(--student-surface-alt)_100%)] sm:p-5 sm:shadow-[var(--student-shadow)] sm:ring-1 sm:ring-black/5 dark:sm:ring-white/8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-4 sm:grid-cols-[1fr_auto] sm:items-start">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)] sm:rounded-[6px] sm:border sm:border-[var(--student-border)] sm:bg-[var(--student-surface-alt)] sm:font-medium sm:tracking-[0.06em] sm:text-[var(--student-text-muted)] sm:ring-0">
                  {resource.category}
                </span>
                {resource.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-500/15">
                    <BadgeCheck className="h-3 w-3" strokeWidth={2} />
                    Verified
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 max-w-3xl text-[30px] font-semibold leading-[1.08] tracking-tight text-[var(--student-text)] sm:text-[34px] sm:font-medium">
                {resource.title}
              </h1>
              <p className="mt-3 max-w-2xl text-[15px] leading-6 text-[var(--student-text-muted)] sm:text-[14px]">
                {resource.description}
              </p>
            </div>

            <div className="mt-8 flex flex-col items-center gap-2 sm:hidden">
              <ResourceFileIcon fileType={resource.fileType} />
              <p className="text-center text-[11px] font-medium text-[var(--student-text-muted)]">
                {resource.fileType} | {resource.fileSize}
              </p>
            </div>

            <div className="hidden items-center gap-3 rounded-[18px] bg-[var(--student-surface)] p-3 shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8 sm:flex">
              <ResourceFileIcon fileType={resource.fileType} />
              <div>
                <p className="text-[13px] font-semibold text-[var(--student-text)]">
                  {resource.fileType}
                </p>
                <p className="mt-1 text-[12px] text-[var(--student-text-muted)]">
                  {resource.fileSize}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:mt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <ResourceProfileSummary resource={resource} />

            <div className="hidden sm:block">
              <IconButton label="Like resource">
                <Heart className="h-4 w-4" strokeWidth={2.1} />
              </IconButton>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-[1fr_1fr_44px] gap-2">
          <PrimaryAction href={resource.downloadUrl ?? resource.fileUrl}>
            <Download className="h-4 w-4" strokeWidth={2.2} />
            Download
          </PrimaryAction>
          <PrimaryAction href={resource.fileUrl} variant="secondary">
            <Eye className="h-4 w-4" strokeWidth={2.2} />
            Preview
          </PrimaryAction>
          <IconButton label="Save resource">
            <Heart className="h-4 w-4" strokeWidth={2.1} />
          </IconButton>
        </div>
      </header>

      <section className="space-y-4">
        <PdfPreviewCard resource={resource} />
      </section>

      <section className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              Details
            </h2>
          </div>
          <DetailsCard resource={resource} />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              Related Resources
            </h2>
            {resource.courseHref ? (
              <Link
                href={`${resource.courseHref}/resources`}
                className="text-[12px] font-semibold text-[var(--student-accent)]"
              >
                View All
              </Link>
            ) : null}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
            {resource.relatedResources.length > 0 ? (
              resource.relatedResources.map((relatedResource) => (
                <RelatedResourceCard
                  key={relatedResource.id}
                  resource={relatedResource}
                />
              ))
            ) : (
              <div className="rounded-[20px] bg-[var(--student-surface)] px-4 py-8 text-center shadow-[var(--student-shadow)] ring-1 ring-black/5 dark:ring-white/8 sm:col-span-2 md:col-span-1 xl:col-span-2">
                <File
                  className="mx-auto h-5 w-5 text-[var(--student-text-soft)]"
                  strokeWidth={2}
                />
                <p className="mt-2 text-[12px] leading-6 text-[var(--student-text-muted)]">
                  Related materials will appear here when more course resources
                  are available.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
