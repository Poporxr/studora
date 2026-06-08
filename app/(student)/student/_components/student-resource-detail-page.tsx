"use client";

import {
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Download,
  Eye,
  File,
  Folder,
  Share2,
  Tag,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect } from "react";

import { clientRateLimitedFetch } from "@/lib/client-rate-limit";
import { StudentBackButton } from "./student-back-button";
import { ExpandableDescription } from "./expandable-description";
import { StudentResourceQuickActions } from "./student-resource-quick-actions";
import type {
  StudentResourceDetail,
  StudentResourceDetailRelated,
} from "./student-resource-detail-data";

const PdfPreviewCard = dynamic(
  () =>
    import("./student-resource-pdf-preview-card").then(
      (module) => module.PdfPreviewCard,
    ),
  {
    loading: () => (
      <section className="flex min-h-[360px] items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-3.5 text-[13px] text-slate-400 dark:border-white/[0.07] dark:bg-[#141416] dark:text-white/30">
        Loading preview...
      </section>
    ),
    ssr: false,
  },
);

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
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/40 dark:shadow-none dark:hover:bg-white/[0.08] dark:hover:text-white/70"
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
      className={`flex shrink-0 flex-col overflow-hidden rounded-[14px] border border-slate-200/80 bg-slate-50 dark:border-white/[0.1] dark:bg-white/[0.06] ${
        compact ? "h-[58px] w-[48px]" : "h-[84px] w-[68px]"
      }`}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-2">
        <div className="h-[3px] w-8 rounded-full bg-slate-300 dark:bg-white/20" />
        <div className="h-[3px] w-7 rounded-full bg-slate-200 dark:bg-white/12" />
        <div className="h-[3px] w-6 rounded-full bg-slate-200 dark:bg-white/12" />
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
      ? "inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-[var(--student-accent)] px-4 text-[13px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
      : "inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 text-[13px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-950 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/70 dark:shadow-none dark:hover:bg-white/[0.08] dark:hover:text-white";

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

function ResourceProfileSummary({ resource }: { resource: StudentResourceDetail }) {
  const initials = resource.author
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const profileContent = (
    <>
      {resource.authorImageUrl ? (
        <Image
          src={resource.authorImageUrl}
          alt={`${resource.author} profile image`}
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-[#141416]"
          unoptimized
        />
      ) : (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-[13px] font-bold text-white ring-2 ring-white dark:ring-[#141416]">
          {initials || "SL"}
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate text-[14px] font-semibold text-slate-950 dark:text-white sm:text-[13px]">
          {resource.author}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-white/40">
          <span className="sm:hidden">Uploaded on {resource.uploadedDate}</span>
          <span className="hidden sm:inline">Uploaded {resource.uploadedAt}</span>
        </p>
      </div>
    </>
  );

  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
      {resource.authorProfileHref ? (
        <Link
          href={resource.authorProfileHref}
          className="flex min-w-0 items-center gap-2.5 transition hover:opacity-80"
        >
          {profileContent}
        </Link>
      ) : (
        <div className="flex min-w-0 items-center gap-2.5">{profileContent}</div>
      )}

      <div className="flex shrink-0 items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[12px] font-medium text-slate-600 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/50 sm:rounded-md sm:px-2 sm:py-1 sm:text-[11px]">
          <Download className="h-3.5 w-3.5 text-[var(--student-accent)] sm:hidden" strokeWidth={2.2} />
          {resource.downloads}
        </span>
        <span className="hidden rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-[11px] text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/40 sm:inline-flex">
          {resource.views}
        </span>
        <span className="hidden rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-[11px] text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/40 sm:inline-flex">
          {resource.fileSize}
        </span>
      </div>
    </div>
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
    <div className="flex items-center gap-3 border-b border-slate-200/80 py-3 first:pt-0 last:border-0 last:pb-0 dark:border-white/[0.05]">
      <Icon className="h-4 w-4 shrink-0 text-[var(--student-accent)]" strokeWidth={2.2} />
      <span className="min-w-0 flex-1 text-[12px] text-slate-500 dark:text-white/35">{label}</span>
      <div className="flex min-w-0 items-center gap-1.5 text-right text-[12px] font-medium text-slate-700 dark:text-white/70">
        {children}
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-white/20" />
      </div>
    </div>
  );
}

function DetailsCard({ resource }: { resource: StudentResourceDetail }) {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none">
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
        {resource.authorProfileHref ? (
          <Link href={resource.authorProfileHref} className="truncate text-[var(--student-accent)]">
            {resource.author}
          </Link>
        ) : (
          <span className="truncate">{resource.author}</span>
        )}
      </DetailRow>
      <DetailRow icon={CalendarDays} label="Uploaded on">
        <span>{resource.uploadedDate}</span>
      </DetailRow>
      <DetailRow icon={Tag} label="Tags">
        <div className="flex min-w-0 flex-wrap justify-end gap-1.5">
          {(resource.tags.length > 0 ? resource.tags : [resource.category]).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[10px] text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/35"
            >
              {tag}
            </span>
          ))}
        </div>
      </DetailRow>
    </section>
  );
}

function RelatedResourceCard({ resource }: { resource: StudentResourceDetailRelated }) {
  return (
    <article className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none dark:hover:border-white/[0.12] dark:hover:bg-[#1c1c20]">
      <div className="flex items-start gap-3">
        <Link href={`/student/resource/${resource.id}`} className="shrink-0">
          <ResourceFileIcon fileType={resource.fileType} compact />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <Link href={`/student/resource/${resource.id}`} className="min-w-0">
              <span className="inline-flex rounded-md bg-[var(--student-accent-soft)] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                {resource.category}
              </span>
              <h3 className="mt-2 line-clamp-2 text-[13px] font-semibold leading-5 text-slate-950 dark:text-white">
                {resource.title}
              </h3>
            </Link>
            <StudentResourceQuickActions
              resourceId={resource.id}
              title={resource.title}
              fileUrl={resource.fileUrl}
              downloadUrl={resource.downloadUrl}
              buttonClassName="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-white/30 dark:hover:bg-white/[0.08] dark:hover:text-white/60"
            />
          </div>
          <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-white/35">
            <span className="truncate">{resource.author}</span>
            <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-white/15" />
            <span>{resource.size}</span>
            <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-white/15" />
            <span>{resource.fileType}</span>
          </div>
        </div>
      </div>
      <Link
        href={`/student/resource/${resource.id}`}
        className="mt-3 flex h-9 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-[12px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/45 dark:hover:bg-white/[0.07] dark:hover:text-white/75"
      >
        Open resource
      </Link>
    </article>
  );
}

export function StudentResourceDetailPage({ resource }: { resource: StudentResourceDetail }) {
  useEffect(() => {
    const controller = new AbortController();

    void clientRateLimitedFetch(
      "/api/student/resource-view",
      {
        body: JSON.stringify({ resourceId: resource.id }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
        signal: controller.signal,
      },
      {
        dedupe: true,
        key: `resource-view:${resource.id}`,
        limit: 3,
        minIntervalMs: 5000,
        windowMs: 60_000,
      },
    ).catch(() => {});

    return () => controller.abort();
  }, [resource.id]);

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ title: resource.title, url: window.location.href });
      return;
    }
    await navigator.clipboard.writeText(window.location.href);
  }

  return (
    <div className="space-y-5 pb-8 pt-1">
      <header className="space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <StudentBackButton
            label="Go back"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/40 dark:shadow-none dark:hover:bg-white/[0.08] dark:hover:text-white/70"
          />
          <div className="flex items-center gap-2">
            <IconButton label="Share resource" onClick={handleShare}>
              <Share2 className="h-4 w-4" strokeWidth={2} />
            </IconButton>
            <StudentResourceQuickActions
              resourceId={resource.id}
              title={resource.title}
              fileUrl={resource.fileUrl}
              downloadUrl={resource.downloadUrl}
              isBookmarked={resource.isBookmarked}
              buttonClassName="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/40 dark:shadow-none dark:hover:bg-white/[0.08] dark:hover:text-white/70"
            />
          </div>
        </div>

        {/* Resource header */}
        <section className="sm:rounded-2xl sm:border sm:border-slate-200/80 sm:bg-white sm:p-5 sm:shadow-sm sm:dark:border-white/[0.07] sm:dark:bg-[#141416] sm:dark:shadow-none">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-4 sm:grid-cols-[1fr_auto] sm:items-start">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-md bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)] sm:rounded-[6px] sm:border sm:border-slate-200/80 sm:bg-slate-50 sm:font-medium sm:tracking-[0.05em] sm:text-slate-500 sm:ring-0 sm:dark:border-white/[0.08] sm:dark:bg-white/[0.04] sm:dark:text-white/40">
                  {resource.category}
                </span>
                {resource.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/[0.1] px-2.5 py-1 text-[10px] font-semibold text-emerald-400">
                    <BadgeCheck className="h-3 w-3" strokeWidth={2} />
                    Verified
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 max-w-3xl break-words text-[24px] font-semibold leading-[1.12] tracking-tight text-slate-950 [overflow-wrap:anywhere] dark:text-white sm:text-[32px] sm:font-medium sm:[overflow-wrap:normal]">
                {resource.title}
              </h1>
              <ExpandableDescription
                text={resource.description}
                threshold={150}
                collapsedLines={2}
                className="mt-3 max-w-2xl text-[15px] leading-6 text-slate-600 dark:text-white/50 sm:text-[14px]"
              />
            </div>

            {/* File icon — mobile */}
            <div className="mt-8 flex flex-col items-center gap-2 sm:hidden">
              <ResourceFileIcon fileType={resource.fileType} />
              <p className="text-center text-[11px] font-medium text-slate-500 dark:text-white/35">
                {resource.fileType} | {resource.fileSize}
              </p>
            </div>

            {/* File icon card — desktop */}
            <div className="hidden items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-white/[0.07] dark:bg-[#1c1c20] sm:flex">
              <ResourceFileIcon fileType={resource.fileType} />
              <div>
                <p className="text-[13px] font-semibold text-slate-800 dark:text-white/80">
                  {resource.fileType}
                </p>
                <p className="mt-1 text-[12px] text-slate-500 dark:text-white/35">
                  {resource.fileSize}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:mt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <ResourceProfileSummary resource={resource} />
          </div>
        </section>

        {/* CTA buttons */}
        <div className="grid grid-cols-2 gap-2">
          <PrimaryAction href={resource.downloadUrl ?? resource.fileUrl}>
            <Download className="h-4 w-4" strokeWidth={2.2} />
            Download
          </PrimaryAction>
          <PrimaryAction href={resource.fileUrl} variant="secondary">
            <Eye className="h-4 w-4" strokeWidth={2.2} />
            Preview
          </PrimaryAction>
        </div>
      </header>

      {/* PDF preview */}
      <section className="space-y-4">
        <PdfPreviewCard resource={resource} />
      </section>

      {/* Details + Related */}
      <section className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start">
        <div className="space-y-3">
          <div className="px-1">
            <h2 className="text-[15px] font-semibold text-slate-950 dark:text-white">Details</h2>
          </div>
          <DetailsCard resource={resource} />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="text-[15px] font-semibold text-slate-950 dark:text-white">Related Resources</h2>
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
                <RelatedResourceCard key={relatedResource.id} resource={relatedResource} />
              ))
            ) : (
              <div className="rounded-xl border border-slate-200/80 bg-white px-4 py-8 text-center shadow-sm dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-none sm:col-span-2 md:col-span-1 xl:col-span-2">
                <File className="mx-auto h-5 w-5 text-slate-300 dark:text-white/20" strokeWidth={2} />
                <p className="mt-2 text-[12px] leading-6 text-slate-400 dark:text-white/30">
                  Related materials will appear here when more course resources are available.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
