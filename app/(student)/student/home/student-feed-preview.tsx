"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { ChevronLeft, ChevronRight, Download, FileText, X } from "lucide-react";
import type { StudentDashboardFeedItem } from "../_components/student-feed-card";
import { openStudentDocument } from "@/lib/student-document-viewer";
import { requestGuestAuthentication } from "../_components/student-account-drawer";

type PreviewItem = Pick<
  StudentDashboardFeedItem,
  | "id"
  | "title"
  | "kind"
  | "mediaUrl"
  | "previewPages"
  | "thumbnailUrl"
  | "badge"
  | "pages"
  | "fileSize"
  | "fileUrl"
  | "previewHref"
  | "guestAuthHref"
>;

export function StudentFeedPreview({
  item,
  renderActions,
  trigger,
}: {
  item: PreviewItem;
  renderActions?: (closePreview: () => void) => ReactNode;
  trigger?: ReactNode;
}) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!item.guestAuthHref) return;
    const closeForAuthentication = () => setPreviewIndex(null);
    window.addEventListener("studora-guest-auth", closeForAuthentication);
    return () => window.removeEventListener("studora-guest-auth", closeForAuthentication);
  }, [item.guestAuthHref]);
  const isPhoto = item.kind !== "RESOURCE" && Boolean(item.mediaUrl);
  const pages = isPhoto
    ? [{ imageUrl: item.mediaUrl!, pageNumber: 1, width: 720, height: 420 }]
    : item.previewPages?.length
      ? item.previewPages
      : item.thumbnailUrl
        ? [
            {
              imageUrl: item.thumbnailUrl,
              pageNumber: 1,
              width: 210,
              height: 297,
            },
          ]
        : [];
  const displayPages =
    !isPhoto && pages.length === 1 ? [pages[0], pages[0]] : pages;

  function openPreview(index: number, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    setPreviewIndex(index);
  }

  return (
    <Dialog.Root
      open={previewIndex !== null}
      onOpenChange={(open) => setPreviewIndex(open ? 0 : null)}
    >
      {trigger ? (
        <Dialog.Trigger asChild ref={triggerRef}>
          {trigger}
        </Dialog.Trigger>
      ) : pages.length ? (
        <div
          aria-label={`${item.title} preview pages`}
          className="flex items-start snap-x snap-mandatory gap-1.5 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {displayPages.map((page, index) => {
            const ratio =
              page.width > 0 && page.height > 0
                ? page.width / page.height
                : 0.72;
            const height = Math.min(ratio < 0.78 ? 268 : 330, 292 / ratio);
            return (
              <button
                key={`${page.pageNumber}:${index}`}
                type="button"
                aria-label={`Preview ${item.title}, page ${page.pageNumber}`}
                aria-haspopup="dialog"
                onClick={(event) =>
                  openPreview(
                    Math.min(index, pages.length - 1),
                    event.currentTarget,
                  )
                }
                className="relative shrink-0 snap-start overflow-hidden rounded-[4px] border border-slate-200 bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-white/10 dark:bg-white/5"
                style={
                  isPhoto
                    ? { width: "100%" }
                    : { width: Math.min(292, height * ratio), maxWidth: "85%" }
                }
              >
                <Image
                  src={page.imageUrl}
                  alt={`${item.title}, page ${page.pageNumber}`}
                  width={page.width}
                  height={page.height}
                  sizes={isPhoto ? "(max-width: 640px) 100vw, 600px" : "292px"}
                  className="block h-auto w-full"
                  unoptimized
                />
              </button>
            );
          })}
        </div>
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={(event) => openPreview(0, event.currentTarget)}
          className="flex w-full items-center gap-3 rounded-[4px] border border-slate-200 p-3 text-left hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
        >
          <FileText className="h-9 w-9 shrink-0 text-slate-400" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-slate-900 dark:text-slate-100">
              {item.title}
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              {[item.badge, item.pages, item.fileSize]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
        </button>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[75] bg-black/65 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            triggerRef.current?.focus({ preventScroll: true });
          }}
          className="fixed inset-x-3 bottom-[max(16px,env(safe-area-inset-bottom))] z-[76] flex h-[88dvh] flex-col overflow-hidden rounded-[32px] bg-white outline-none dark:bg-[#0d0d0d] md:inset-x-[max(24px,calc((100vw-1280px)/2))] md:inset-y-6 md:h-[calc(100dvh-48px)] md:overflow-hidden md:rounded-2xl"
        >
          <FeedPreviewViewer
            key={previewIndex}
            initialIndex={previewIndex ?? 0}
            item={item}
            pages={pages}
            actions={renderActions?.(() => setPreviewIndex(null))}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function FeedPreviewViewer({
  item,
  pages,
  initialIndex,
  actions,
}: {
  item: PreviewItem;
  pages: NonNullable<StudentDashboardFeedItem["previewPages"]>;
  initialIndex: number;
  actions: ReactNode;
}) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const railRef = useRef<HTMLDivElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const rail = railRef.current;
    if (rail) rail.scrollLeft = initialIndex * rail.clientWidth;
  }, [initialIndex]);
  useEffect(() => {
    activeThumbRef.current?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [activeIndex]);

  function navigate(index: number) {
    const rail = railRef.current;
    if (!rail || index < 0 || index >= pages.length) return;
    rail.scrollTo({
      left: index * rail.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <>
      <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 dark:border-white/10">
        <Dialog.Title className="min-w-0 truncate text-sm font-bold">
          {item.title}
        </Dialog.Title>
        <div className="flex shrink-0 items-center gap-2">
          {pages.length ? (
            <span
              aria-live="polite"
              className="text-xs tabular-nums text-slate-500"
            >
              {activeIndex + 1} / {pages.length}
            </span>
          ) : null}
          <Dialog.Close
            aria-label="Close preview"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </Dialog.Close>
        </div>
      </header>
      <div className="relative min-h-0 flex-1 bg-slate-100 dark:bg-black">
        {pages.length ? (
          <div
            ref={railRef}
            tabIndex={0}
            aria-label="Image preview; use left and right arrows to navigate"
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                event.preventDefault();
                navigate(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
              }
            }}
            onScroll={(event) => {
              const rail = event.currentTarget;
              setActiveIndex(
                Math.min(
                  pages.length - 1,
                  Math.max(0, Math.round(rail.scrollLeft / rail.clientWidth)),
                ),
              );
            }}
            className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {pages.map((page, index) => (
              <div
                key={`${page.pageNumber}:${index}`}
                className="relative h-full w-full shrink-0 snap-center"
              >
                <Image
                  src={page.imageUrl}
                  alt={`${item.title}, page ${page.pageNumber}`}
                  fill
                  sizes="(max-width: 768px) 100vw, 1000px"
                  className="object-contain p-2 sm:p-4"
                  unoptimized
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-500">
            <FileText className="h-12 w-12" />
            <p className="text-sm">
              A page preview isn’t available for this document.
            </p>
            <button
              type="button"
              onClick={() => item.guestAuthHref ? requestGuestAuthentication(item.guestAuthHref) : openStudentDocument(item.id)}
              className="font-semibold underline"
            >
              View full document
            </button>
          </div>
        )}
        {pages.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous page"
              disabled={activeIndex === 0}
              onClick={() => navigate(activeIndex - 1)}
              className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm disabled:invisible"
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              aria-label="Next page"
              disabled={activeIndex === pages.length - 1}
              onClick={() => navigate(activeIndex + 1)}
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm disabled:invisible"
            >
              <ChevronRight />
            </button>
          </>
        ) : null}
      </div>
      <footer className="shrink-0 border-t border-slate-200 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 dark:border-white/10">
        {pages.length > 1 ? (
          <div className="mb-2 flex gap-2 overflow-x-auto py-1 [scrollbar-width:none]">
            {pages.map((page, index) => (
              <button
                key={`${page.pageNumber}:${index}`}
                ref={index === activeIndex ? activeThumbRef : undefined}
                type="button"
                aria-label={`Go to page ${page.pageNumber}`}
                aria-current={index === activeIndex ? "true" : undefined}
                onClick={() => navigate(index)}
                className={`relative h-8 w-6 md:h-14 md:w-10 shrink-0 overflow-hidden rounded border ${index === activeIndex ? "border-[var(--student-accent)] ring-1 ring-[var(--student-accent)]" : "border-slate-200 dark:border-white/10"}`}
              >
                <Image
                  src={page.imageUrl}
                  alt=""
                  fill
                  sizes="40px"
                  className="object-contain"
                  unoptimized
                />
              </button>
            ))}
          </div>
        ) : null}
        {item.kind === "RESOURCE" || item.fileUrl ? (
          <div
            className={`mb-2 grid gap-3 ${
              item.kind === "RESOURCE" && item.fileUrl
                ? "grid-cols-2"
                : "grid-cols-1"
            }`}
          >
            {item.kind === "RESOURCE" ? (
              <button
                type="button"
                onClick={() => item.guestAuthHref ? requestGuestAuthentication(item.guestAuthHref) : openStudentDocument(item.id)}
                className="flex min-h-11 md:min-h-9 items-center justify-center gap-2 rounded-full bg-[var(--student-accent)] px-4 text-sm md:text-xs font-semibold text-white"
              >
                <FileText className="h-3.5 w-3.5" />
                View
              </button>
            ) : null}
            {item.fileUrl ? (
              <a
                href={item.guestAuthHref ?? `/api/student/resource-file?resourceId=${encodeURIComponent(item.id)}&download=1`}
                className="flex min-h-11 md:min-h-9 items-center justify-center gap-2 rounded-full border border-slate-200 px-4 text-sm md:text-xs font-semibold hover:bg-slate-50 dark:border-white/15 dark:hover:bg-white/5"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            ) : null}
          </div>
        ) : null}
        <div className="hidden md:block">{actions}</div>
      </footer>
    </>
  );
}
