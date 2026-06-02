"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  MutableRefObject,
  RefObject,
  TouchEvent as ReactTouchEvent,
} from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpFromLine,
  BarChart3,
  BookOpenText,
  Check,
  SquarePen,
  MessageCircle,
  MoreHorizontal,
  Eye,
  Flag,
  Repeat2,
  TrendingUp,
  UsersRound,
  FileImage,
  Globe2,
  Link2,
  ListChecks,
  School,
  Type,
  CalendarDays,
  X,
} from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { ExpandableDescription } from "../_components/expandable-description";
import { LocalLikeButton } from "../_components/local-like-button";
import { PostBookmarkButton } from "../_components/post-bookmark-button";
import { useStudentAccountDrawer } from "../_components/student-account-drawer";
import { StudentNotificationsTrigger } from "../_components/student-notifications";
import { StudentResourceReportDialog } from "../_components/student-resource-report-dialog";
import {
  buildStudentPostSnapshot,
  writeStudentCommentsSnapshot,
  writeStudentPostSnapshot,
} from "../_components/student-post-transfer";
import type {
  StudentPost,
  StudentPostComment,
} from "../_components/student-post-data";
import { StudoraLogo } from "../_components/studora-logo";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";
import type { StudentResourceUploadCourseOption } from "@/lib/student-resource-upload-options";

const StudentDashboardUploadClient = dynamic(
  () =>
    import("./student-dashboard-upload-client").then(
      (mod) => mod.StudentDashboardUploadClient,
    ),
  { loading: () => null, ssr: false },
);

const StudentPostPage = dynamic(
  () =>
    import("../_components/student-post-page").then(
      (mod) => mod.StudentPostPage,
    ),
  { loading: () => <PostOverlayLoading />, ssr: false },
);

type FeedTab = {
  id: "my-university" | "across-universities";
  label: string;
  icon: LucideIcon;
};

type UploadOptionsState =
  | { courses: StudentResourceUploadCourseOption[]; error: null; status: "ready" }
  | { courses: null; error: string | null; status: "idle" | "loading" | "error" };

type SelectedPostState = {
  commentsActive: boolean;
  post: StudentPost;
};

function PostOverlayLoading() {
  return (
    <div className="flex min-h-full w-full items-center justify-center bg-[var(--student-app-bg)]">
      <div className="w-full max-w-[640px] animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)] bg-[var(--student-surface)] px-5 py-6 md:min-h-full md:border-x md:border-[var(--student-border)]">
        <div className="flex items-center justify-between">
          <div className="h-9 w-9 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="h-4 w-16 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="h-9 w-9 rounded-full bg-[var(--student-surface-alt)]" />
        </div>
        <div className="mt-8 flex gap-3">
          <div className="h-11 w-11 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="h-4 w-2/3 rounded-full bg-[var(--student-surface-alt)]" />
            <div className="h-6 w-full rounded-full bg-[var(--student-surface-alt)]" />
            <div className="h-24 rounded-2xl bg-[var(--student-surface-alt)]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export type StudentDashboardFeedItem = {
  id: string;
  author: string;
  authorId: string | null;
  authorHandle: string;
  authorImageUrl: string | null;
  authorProfileHref: string;
  authorVerified: boolean;
  badge: string;
  category: string;
  code: string;
  comments: string;
  description: string;
  departmentInitials: string;
  departmentTone: "blue" | "emerald" | "amber" | "rose" | "violet";
  fileSize: string;
  href: string;
  likes: string;
  viewerLiked?: boolean;
  viewerBookmarked?: boolean;
  meta: string;
  pages: string;
  previewHref: string;
  previewBody: string;
  previewTitle: string;
  reposts: string;
  time: string;
  title: string;
  universityAbbreviation?: string;
  universityName?: string;
  views: string;
};

export type StudentDashboardTrend = {
  title: string;
  context: string;
  posts: string;
  href: string;
};

export type StudentDashboardContributor = {
  name: string;
  handle: string;
  imageUrl: string | null;
  meta: string;
  initials: string;
  href: string;
  tone: StudentDashboardFeedItem["departmentTone"];
  topContributor: boolean;
};

export type StudentDashboardCourseTrend = {
  code: string;
  title: string;
  resources: string;
  href: string;
};

export type StudentDashboardRightRailData = {
  campusTrends: StudentDashboardTrend[];
  topContributors: StudentDashboardContributor[];
  trendingCourses: StudentDashboardCourseTrend[];
};

export type StudentDashboardViewer = {
  imageUrl: string | null;
  initials: string;
  userId: string;
};

type FeedTabId = FeedTab["id"];
type FeedPageState = {
  error: string | null;
  hasFetched: boolean;
  showingOlder: boolean;
  items: StudentDashboardFeedItem[];
  nextCursor: string | null;
  status: "idle" | "loading" | "ready";
};

type FeedApiResponse = {
  items: StudentDashboardFeedItem[];
  nextCursor: string | null;
};

type StoredFeedSession = {
  activeFeedTab: FeedTabId;
  feedPages: Record<FeedTabId, FeedPageState>;
  savedAt?: number;
  scrollByTab?: Partial<Record<FeedTabId, number>>;
  scrollTop: number;
};

const feedSessionKeyPrefix = "studora:student-home-feed:v2";
const feedSessionMaxAgeMs = 10 * 60 * 1000;
const maxStoredFeedItemsPerTab = 48;
const feedImpressionDwellMs = 1400;
const feedImpressionMinRatio = 0.6;
const feedImpressionMinWidthRatio = 0.7;
const feedImpressionMinVisibleHeightPx = 180;
const feedImpressionBatchSize = 8;
const feedImpressionFlushDelayMs = 900;

function getFeedSessionKey(userId: string) {
  return `${feedSessionKeyPrefix}:${userId}`;
}

const feedTabs: FeedTab[] = [
  { id: "my-university", label: "My university", icon: School },
  { id: "across-universities", label: "Across universities", icon: Globe2 },
];

const emptyFeedState = (): FeedPageState => ({
  error: null,
  hasFetched: false,
  showingOlder: false,
  items: [],
  nextCursor: null,
  status: "idle",
});

function getEmptyFeedPages(
  initialFeed?: FeedApiResponse,
): Record<FeedTabId, FeedPageState> {
  return {
    "across-universities": emptyFeedState(),
    "my-university": initialFeed
      ? {
          error: null,
          hasFetched: true,
          showingOlder: false,
          items: initialFeed.items,
          nextCursor: initialFeed.nextCursor,
          status: "ready",
        }
      : emptyFeedState(),
  };
}

function dedupeFeedItems(items: StudentDashboardFeedItem[]) {
  const seen = new Set<string>();
  const deduped: StudentDashboardFeedItem[] = [];

  for (const item of items) {
    if (seen.has(item.id)) continue;

    seen.add(item.id);
    deduped.push(item);
  }

  return deduped;
}

function normalizeStoredFeedPage(page?: FeedPageState): FeedPageState {
  if (!page) return emptyFeedState();

  const items = Array.isArray(page.items)
    ? dedupeFeedItems(page.items).slice(0, maxStoredFeedItemsPerTab)
    : [];
  const status =
    page.status === "loading" ? (items.length > 0 ? "ready" : "idle") : page.status;

  return {
    error: typeof page.error === "string" ? page.error : null,
    hasFetched: Boolean(page.hasFetched),
    showingOlder: Boolean(page.showingOlder),
    items,
    nextCursor: typeof page.nextCursor === "string" ? page.nextCursor : null,
    status: status === "ready" || status === "idle" || status === "loading"
      ? status
      : items.length > 0
        ? "ready"
        : "idle",
  };
}

function trimStoredFeedPages(
  feedPages: Record<FeedTabId, FeedPageState>,
): Record<FeedTabId, FeedPageState> {
  return {
    "across-universities": normalizeStoredFeedPage(feedPages["across-universities"]),
    "my-university": normalizeStoredFeedPage(feedPages["my-university"]),
  };
}

function readStoredFeedSession(key: string): StoredFeedSession | null {
  if (typeof window === "undefined") return null;

  try {
    const rawSession = window.sessionStorage.getItem(key);
    if (!rawSession) return null;

    const parsed = JSON.parse(rawSession) as Partial<StoredFeedSession>;
    if (
      typeof parsed.savedAt === "number" &&
      Date.now() - parsed.savedAt > feedSessionMaxAgeMs
    ) {
      window.sessionStorage.removeItem(key);
      return null;
    }

    if (
      parsed.activeFeedTab !== "my-university" &&
      parsed.activeFeedTab !== "across-universities"
    ) {
      return null;
    }

    if (!parsed.feedPages) return null;

    const feedPages = trimStoredFeedPages(
      parsed.feedPages as Record<FeedTabId, FeedPageState>,
    );

    return {
      activeFeedTab: parsed.activeFeedTab,
      feedPages,
      savedAt: parsed.savedAt,
      scrollByTab: parsed.scrollByTab ?? {
        [parsed.activeFeedTab]:
          typeof parsed.scrollTop === "number" ? parsed.scrollTop : 0,
      },
      scrollTop: typeof parsed.scrollTop === "number" ? parsed.scrollTop : 0,
    };
  } catch {
    return null;
  }
}

function writeStoredFeedSession(key: string, session: StoredFeedSession) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      key,
      JSON.stringify({
        ...session,
        feedPages: trimStoredFeedPages(session.feedPages),
        savedAt: Date.now(),
      }),
    );
  } catch {
    // Session storage can be unavailable in restricted browser modes.
  }
}

function isProductionGradeFeedImpression(entry: IntersectionObserverEntry) {
  const targetRect = entry.boundingClientRect;
  const visibleRect = entry.intersectionRect;

  if (!entry.isIntersecting || targetRect.width <= 0 || targetRect.height <= 0) {
    return false;
  }

  const widthRatio = visibleRect.width / targetRect.width;
  const visibleHeight = visibleRect.height;
  const requiredVisibleHeight = Math.min(
    feedImpressionMinVisibleHeightPx,
    targetRect.height * feedImpressionMinRatio,
  );

  return (
    entry.intersectionRatio >= feedImpressionMinRatio &&
    widthRatio >= feedImpressionMinWidthRatio &&
    visibleHeight >= requiredVisibleHeight
  );
}

function useStudentFeedImpressionTracking({
  activeFeedItems,
  activeFeedTab,
  feedRef,
}: {
  activeFeedItems: StudentDashboardFeedItem[];
  activeFeedTab: FeedTabId;
  feedRef: RefObject<HTMLDivElement | null>;
}) {
  const flushTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingIdsRef = useRef<Set<string>>(new Set());
  const sentIdsRef = useRef<Set<string>>(new Set());
  const visibleTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const flushPendingImpressions = useCallback(() => {
    if (flushTimeoutRef.current) {
      clearTimeout(flushTimeoutRef.current);
      flushTimeoutRef.current = null;
    }

    const resourceIds = Array.from(pendingIdsRef.current).slice(0, 20);
    if (resourceIds.length === 0) return;

    for (const resourceId of resourceIds) {
      pendingIdsRef.current.delete(resourceId);
    }

    void clientRateLimitedFetch(
      "/api/student/home-feed/impressions",
      {
        body: JSON.stringify({
          resourceIds,
          source: "student-home-feed",
          tab: activeFeedTab,
        }),
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        method: "POST",
      },
      {
        dedupe: false,
        key: "student-home-feed-impressions",
        limit: 30,
        minIntervalMs: 250,
        windowMs: 60_000,
      },
    )
      .then((response) => {
        if (!response.ok) throw new Error("Feed impressions were not accepted.");
      })
      .catch(() => {
        for (const resourceId of resourceIds) {
          pendingIdsRef.current.add(resourceId);
          sentIdsRef.current.delete(resourceId);
        }
      });
  }, [activeFeedTab]);

  const queueImpression = useCallback(
    (resourceId: string) => {
      if (sentIdsRef.current.has(resourceId)) return;

      sentIdsRef.current.add(resourceId);
      pendingIdsRef.current.add(resourceId);

      if (pendingIdsRef.current.size >= feedImpressionBatchSize) {
        flushPendingImpressions();
        return;
      }

      if (!flushTimeoutRef.current) {
        flushTimeoutRef.current = setTimeout(
          flushPendingImpressions,
          feedImpressionFlushDelayMs,
        );
      }
    },
    [flushPendingImpressions],
  );

  useEffect(() => {
    const feedElement = feedRef.current;
    const cards = Array.from(
      feedElement?.querySelectorAll<HTMLElement>("[data-feed-item-id]") ?? [],
    );

    if (cards.length === 0) return;

    const clearTimer = (resourceId: string) => {
      const timer = visibleTimersRef.current.get(resourceId);
      if (!timer) return;

      clearTimeout(timer);
      visibleTimersRef.current.delete(resourceId);
    };

    const startTimer = (resourceId: string) => {
      if (
        document.visibilityState !== "visible" ||
        sentIdsRef.current.has(resourceId) ||
        visibleTimersRef.current.has(resourceId)
      ) {
        return;
      }

      const timer = setTimeout(() => {
        visibleTimersRef.current.delete(resourceId);

        if (document.visibilityState === "visible") {
          queueImpression(resourceId);
        }
      }, feedImpressionDwellMs);

      visibleTimersRef.current.set(resourceId, timer);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const resourceId = (entry.target as HTMLElement).dataset.feedItemId;
          if (!resourceId) continue;

          if (isProductionGradeFeedImpression(entry)) {
            startTimer(resourceId);
          } else {
            clearTimer(resourceId);
          }
        }
      },
      {
        root: window.innerWidth >= 768 ? feedElement : null,
        threshold: [0, 0.25, 0.5, 0.6, 0.75, 1],
      },
    );

    for (const card of cards) {
      observer.observe(card);
    }

    return () => {
      observer.disconnect();

      for (const card of cards) {
        const resourceId = card.dataset.feedItemId;
        if (resourceId) clearTimer(resourceId);
      }
    };
  }, [activeFeedItems, activeFeedTab, feedRef, queueImpression]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        for (const timer of visibleTimersRef.current.values()) {
          clearTimeout(timer);
        }

        visibleTimersRef.current.clear();
        flushPendingImpressions();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", flushPendingImpressions);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", flushPendingImpressions);

      if (flushTimeoutRef.current) {
        clearTimeout(flushTimeoutRef.current);
      }
    };
  }, [flushPendingImpressions]);
}

const toneConfig: Record<
  StudentDashboardFeedItem["departmentTone"],
  { avatar: string; badge: string; ring: string }
> = {
  amber: {
    avatar: "bg-amber-500 text-white",
    badge: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    ring: "ring-amber-200 dark:ring-amber-500/20",
  },
  blue: {
    avatar: "bg-blue-600 text-white",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    ring: "ring-blue-200 dark:ring-blue-500/20",
  },
  emerald: {
    avatar: "bg-emerald-600 text-white",
    badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    ring: "ring-emerald-200 dark:ring-emerald-500/20",
  },
  rose: {
    avatar: "bg-rose-500 text-white",
    badge: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
    ring: "ring-rose-200 dark:ring-rose-500/20",
  },
  violet: {
    avatar: "bg-violet-600 text-white",
    badge: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
    ring: "ring-violet-200 dark:ring-violet-500/20",
  },
};

function FeedAction({
  icon: Icon,
  label,
  accent,
  href,
  onClick,
  onMouseEnter,
  onTouchStart,
}: {
  icon: LucideIcon;
  label?: string;
  accent?: boolean;
  href?: string;
  onClick?: (event: ReactMouseEvent<HTMLAnchorElement>) => void;
  onMouseEnter?: () => void;
  onTouchStart?: (event: ReactTouchEvent<HTMLAnchorElement>) => void;
}) {
  const className = `group inline-flex min-w-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition-all duration-150 ${
    accent
      ? "text-[var(--student-accent)] hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent-strong)]"
      : "text-[var(--student-text-soft)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
  }`;
  const content = (
    <>
      <Icon
        className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110"
        strokeWidth={2}
      />
      {label ? <span className="text-[11px] tabular-nums">{label}</span> : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={className}
        aria-label="Open post comments"
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onTouchStart={onTouchStart}
      >
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className}>
      {content}
    </button>
  );
}

function getCardAvatarImageUrl(
  item: StudentDashboardFeedItem,
  viewer: StudentDashboardViewer,
) {
  if (
    item.authorId &&
    item.authorId !== viewer.userId &&
    item.authorImageUrl &&
    viewer.imageUrl &&
    item.authorImageUrl === viewer.imageUrl
  ) {
    return null;
  }

  return item.authorImageUrl;
}

function DeptAvatar({
  item,
  viewer,
}: {
  item: StudentDashboardFeedItem;
  viewer: StudentDashboardViewer;
}) {
  const avatarImageUrl = getCardAvatarImageUrl(item, viewer);

  if (avatarImageUrl) {
    return (
      <Link
        href={item.authorProfileHref}
        aria-label={`Open ${item.author} profile`}
        className="shrink-0"
      >
        <Image
          src={avatarImageUrl}
          alt={`${item.author} profile image`}
          width={44}
          height={44}
          className="h-11 w-11 rounded-full object-cover transition-transform duration-150 hover:scale-105 md:h-10 md:w-10"
          unoptimized
        />
      </Link>
    );
  }

  return (
    <Link
      href={item.authorProfileHref}
      aria-label={`Open ${item.author} profile`}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[12px] font-black transition-transform duration-150 hover:scale-105 md:h-10 md:w-10 md:text-[11px] ${toneConfig[item.departmentTone].avatar}`}
    >
      {item.departmentInitials}
    </Link>
  );
}

function PdfPreview({ item }: { item: StudentDashboardFeedItem }) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface-alt)] md:rounded-xl">
      <div className="flex items-stretch">
        {/* PDF icon column */}
        <div className="flex w-14 shrink-0 flex-col items-center justify-center border-r border-[var(--student-border)] bg-[var(--student-surface)] py-4">
          <span className="relative flex h-9 w-7 flex-col items-center justify-center rounded-[6px] bg-red-500 text-[9px] font-black leading-none text-white shadow-sm">
            <span className="absolute -right-0 top-0 h-2.5 w-2.5 rounded-bl-[4px] rounded-tr-[6px] bg-red-300" />
            PDF
          </span>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 px-4 py-3">
          <p className="truncate text-[12px] font-bold text-[var(--student-text)]">
            {item.previewTitle}
          </p>
          <p className="mt-1 line-clamp-2 text-[11px] leading-[1.6] text-[var(--student-text-muted)]">
            {item.previewBody}
          </p>
        </div>

        {/* Meta column */}
        <div className="flex shrink-0 flex-col items-end justify-center gap-1 border-l border-[var(--student-border)] px-4 py-3 text-[11px] font-medium text-[var(--student-text-soft)]">
          <span>{item.fileSize}</span>
          <span>{item.pages}</span>
        </div>
      </div>
    </div>
  );
}

function BadgePill({
  label,
  tone: _tone,
}: {
  label: string;
  tone: StudentDashboardFeedItem["departmentTone"];
}) {
  void _tone;

  return (
    <span className="inline-flex items-center text-[10px] font-black uppercase tracking-[0.1em] text-[var(--student-accent)]">
      {label}
    </span>
  );
}

function ViewerAvatar({
  viewer,
  className,
}: {
  viewer: StudentDashboardViewer;
  className: string;
}) {
  if (viewer.imageUrl) {
    return (
      <Image
        src={viewer.imageUrl}
        alt="Student profile image"
        width={44}
        height={44}
        className={`${className} object-cover`}
        unoptimized
      />
    );
  }

  return (
    <DefaultImage
      alt="Student profile image"
      variant="avatar"
      initials={viewer.initials}
      tone="violet"
      className={className}
    />
  );
}

function DesktopComposer({
  onUploadOpen,
  viewer,
}: {
  onUploadOpen: () => void;
  viewer: StudentDashboardViewer;
}) {
  const composerTools = [
    { icon: FileImage, label: "Attach media" },
    { icon: Link2, label: "Attach link" },
    { icon: ListChecks, label: "Add list" },
    { icon: Type, label: "Format text" },
    { icon: CalendarDays, label: "Schedule post" },
  ];

  return (
    <div className="hidden border-b border-[var(--student-border)] px-5 py-4 md:block">
      <div className="flex gap-4">
        <ViewerAvatar
          viewer={viewer}
          className="h-11 w-11 rounded-full ring-1 ring-[var(--student-accent-border)]"
        />
        <div className="min-w-0 flex-1 rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3">
          <button
            type="button"
            onClick={onUploadOpen}
            className="block w-full truncate text-left text-[15px] font-medium text-[var(--student-text-muted)]"
          >
            Share a note, handout, or past question
          </button>
          <div className="mt-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {composerTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.label}
                    type="button"
                    aria-label={tool.label}
                    title={tool.label}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)]"
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onUploadOpen}
              className="rounded-full bg-[var(--student-accent)] px-5 py-2 text-[13px] font-extrabold text-white shadow-[var(--student-shadow)] transition hover:bg-[var(--student-accent-strong)]"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DesktopFeedTabs({
  activeFeedTab,
  onFeedTabChange,
}: {
  activeFeedTab: FeedTab["id"];
  onFeedTabChange: (tab: FeedTab["id"]) => void;
}) {
  return (
    <nav
      className="sticky top-0 z-30 hidden h-16 grid-cols-2 border-b border-[var(--student-border)] bg-[var(--student-shell-strong)] backdrop-blur-xl md:grid"
      aria-label="Feed filters"
    >
      {feedTabs.map((tab) => {
        const Icon = tab.icon;
        const active = activeFeedTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onFeedTabChange(tab.id)}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center justify-center gap-2 px-4 text-[14px] font-extrabold transition-colors duration-150 ${
              active
                ? "text-[var(--student-accent)]"
                : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={2.5} />
            {tab.label}
            {active ? (
              <span className="absolute inset-x-9 bottom-0 h-[3px] rounded-t-full bg-[var(--student-accent)]" />
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}

function DesktopRightRail({
  rightRail,
}: {
  rightRail: StudentDashboardRightRailData;
}) {
  return (
    /*
     * RIGHT RAIL — full height, independent scroll like a sidebar.
     * h-full + overflow-y-auto gives it its own scroll container.
     * Scrollbar is hidden visually but still functional.
     */
    <aside className="hidden h-full w-[320px] shrink-0 overflow-y-auto border-l border-[var(--student-border)] px-4 py-4 lg:block xl:w-[360px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="space-y-3">
        {/* Campus Trends */}
        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Trending on campus
            </h2>
          </div>
          {rightRail.campusTrends.length > 0 ? (
            <div className="space-y-3">
              {rightRail.campusTrends.map((trend) => (
              <Link
                key={`${trend.href}-${trend.title}`}
                href={trend.href}
                className="flex items-center gap-2 rounded-lg px-1 py-1 transition hover:bg-[var(--student-surface-alt)]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-bold text-[var(--student-text)]">
                    {trend.title}
                  </p>
                  <p className="truncate text-[10.5px] text-[var(--student-text-muted)]">
                    {trend.context}
                  </p>
                </div>
                <span className="shrink-0 text-[10.5px] font-semibold tabular-nums text-[var(--student-text-soft)]">
                  {trend.posts}
                </span>
                <MoreHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--student-text-muted)]" />
              </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-3 text-[12px] leading-5 text-[var(--student-text-muted)]">
              No campus trends are available yet.
            </p>
          )}
          {rightRail.campusTrends.length > 0 ? (
            <Link
              href="/student/search"
              className="mt-3 inline-flex text-[11.5px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)]"
            >
              Show more
            </Link>
          ) : null}
        </section>

        {/* Top Contributors */}
        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="mb-3 flex items-center gap-2">
            <UsersRound className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Top contributors
            </h2>
          </div>
          {rightRail.topContributors.length > 0 ? (
            <div className="space-y-3">
              {rightRail.topContributors.map((contributor) => {
              const tone = toneConfig[contributor.tone];
              return (
                <Link
                  key={contributor.handle}
                  href={contributor.href}
                  className="group flex items-center gap-2.5 rounded-lg transition hover:bg-[var(--student-surface-alt)]"
                >
                  {contributor.imageUrl ? (
                    <Image
                      src={contributor.imageUrl}
                      alt={`${contributor.name} profile image`}
                      width={32}
                      height={32}
                      className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-[var(--student-border)]"
                      unoptimized
                    />
                  ) : (
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-black ring-1 ring-[var(--student-border)] ${tone.avatar}`}
                    >
                      {contributor.initials}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1">
                      <p className="truncate text-[12px] font-bold text-[var(--student-text)]">
                        {contributor.name}
                      </p>
                      {contributor.topContributor ? (
                        <span className="shrink-0 rounded-full bg-[var(--student-accent-soft)] px-1.5 py-px text-[9px] font-bold text-[var(--student-accent)]">
                          Top
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[10.5px] text-[var(--student-text-muted)]">
                      {contributor.meta || contributor.handle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--student-accent)] px-3 py-1 text-[11px] font-bold text-[var(--student-accent)] transition group-hover:bg-[var(--student-accent)] group-hover:text-white">
                    View
                  </span>
                </Link>
              );
              })}
            </div>
          ) : (
            <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-3 text-[12px] leading-5 text-[var(--student-text-muted)]">
              No contributor data is available yet.
            </p>
          )}
          {rightRail.topContributors.length > 0 ? (
            <Link
              href="/student/search"
              className="mt-3 inline-flex text-[11.5px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)]"
            >
              Show more
            </Link>
          ) : null}
        </section>

        {/* Trending Courses */}
        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="mb-3 flex items-center gap-2">
            <BookOpenText className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Trending courses
            </h2>
          </div>
          {rightRail.trendingCourses.length > 0 ? (
            <div className="space-y-1">
              {rightRail.trendingCourses.map((course) => (
              <Link
                key={course.code}
                href={course.href}
                className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 transition hover:bg-[var(--student-surface-alt)]"
              >
                <span className="w-[58px] shrink-0 rounded-md border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-1.5 py-0.5 text-center text-[10px] font-extrabold text-[var(--student-accent)]">
                  {course.code}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[var(--student-text-muted)]">
                  {course.title}
                </span>
                <span className="shrink-0 text-[10.5px] font-semibold text-[var(--student-text-soft)]">
                  {course.resources}
                </span>
              </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-3 text-[12px] leading-5 text-[var(--student-text-muted)]">
              No course trend data is available yet.
            </p>
          )}
          {rightRail.trendingCourses.length > 0 ? (
            <Link
              href="/student/courses"
              className="mt-3 inline-flex text-[11.5px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)]"
            >
              View all courses
            </Link>
          ) : null}
        </section>
      </div>
    </aside>
  );
}

function DesktopRightRailSkeleton() {
  return (
    <aside className="hidden h-full w-[320px] shrink-0 overflow-y-auto border-l border-[var(--student-border)] px-4 py-4 lg:block xl:w-[360px]">
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, section) => (
          <section
            key={section}
            className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]"
          >
            <div className="mb-4 flex items-center gap-2">
              <div className="h-4 w-4 rounded-full bg-[var(--student-surface-alt)]" />
              <div className="h-3.5 w-28 rounded-full bg-[var(--student-surface-alt)]" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: section === 2 ? 4 : 3 }, (_, item) => (
                <div key={item} className="flex animate-pulse items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-[var(--student-surface-alt)]" />
                  <div className="min-w-0 flex-1">
                    <div className="h-3 w-4/5 rounded-full bg-[var(--student-surface-alt)]" />
                    <div className="mt-1.5 h-2.5 w-3/5 rounded-full bg-[var(--student-surface-alt)]" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}

function FeedCard({
  active,
  item,
  onOpenPost,
  showUniversity,
  viewer,
}: {
  active: boolean;
  item: StudentDashboardFeedItem;
  onOpenPost: (post: StudentPost, options?: { commentsActive?: boolean }) => void;
  showUniversity: boolean;
  viewer: StudentDashboardViewer;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const getPostSnapshot = () => buildStudentPostSnapshot({ item, viewer });

  const handlePostNavigation = () => {
    writeStudentPostSnapshot(getPostSnapshot());
  };

  const handlePostOpen = (
    event: ReactMouseEvent<HTMLAnchorElement>,
    options?: { commentsActive?: boolean },
  ) => {
    handlePostNavigation();

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    onOpenPost(getPostSnapshot(), options);
  };

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <>
      <article
        data-feed-item-id={item.id}
        data-active={active}
        className={`group relative border-b border-[var(--student-border)] px-4 pb-1.5 pt-4 transition-colors duration-300 sm:px-6 md:px-5 md:pb-1.5 md:pt-4 ${
          active
            ? "bg-[var(--student-surface-alt)]"
            : "hover:bg-[var(--student-surface-alt)]"
        }`}
      >
      <div className="flex gap-3 md:gap-4">
        <div className="flex flex-col items-center gap-2 pt-0.5">
          <DeptAvatar item={item} viewer={viewer} />
        </div>

        <div className="min-w-0 flex-1 pb-0.5">
          {/* Header row */}
          <div className="flex min-w-0 items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                <Link
                  href={item.authorProfileHref}
                  className="truncate text-[13.5px] font-extrabold text-[var(--student-text)] transition hover:text-[var(--student-accent)] sm:text-[14px] md:text-[13px]"
                >
                  {item.author}
                </Link>
                {item.authorVerified ? (
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white"
                    title="Verified student"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                ) : null}
                <span className="text-[12px] text-[var(--student-text-muted)]">
                  {item.authorHandle}
                </span>
                <span className="text-[var(--student-text-soft)]">.</span>
                <span className="text-[12px] text-[var(--student-text-muted)]">
                  {item.time}
                </span>
              </div>

              {showUniversity && item.universityName ? (
                <div
                  title={item.universityName}
                  className="mt-1 flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-[var(--student-text-muted)]"
                >
                  <School className="h-3.5 w-3.5 shrink-0 text-[var(--student-text-soft)]" />
                  <span className="min-w-0 truncate sm:whitespace-normal">
                    {item.universityName}
                  </span>
                </div>
              ) : null}

              {/* Course tags */}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {[item.category, item.meta].map((tag) => (
                  <span
                    key={tag}
                    className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[var(--student-accent)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="More options"
                onClick={() => setMenuOpen((current) => !current)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--student-text-soft)] opacity-100 transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] md:opacity-0 md:group-hover:opacity-100"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 top-8 z-40 w-44 rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[var(--student-shadow-lg)]"
                >
                  <Link
                    href={item.previewHref}
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Preview resource
                  </Link>
                  <div className="my-1 h-px bg-[var(--student-border)]" />
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-rose-600 transition hover:bg-rose-500/10"
                    onClick={() => {
                      setMenuOpen(false);
                      setReportOpen(true);
                    }}
                  >
                    <Flag className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Report resource
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* Content */}
          <Link
            href={item.href}
            className="mt-2.5 block"
            onClick={(event) => handlePostOpen(event)}
            onMouseEnter={handlePostNavigation}
            onTouchStart={handlePostNavigation}
          >
            <h2 className="text-[15px] font-extrabold leading-snug tracking-tight text-[var(--student-text)] sm:text-[17px] md:text-[14px]">
              {item.title}
            </h2>
          </Link>
          <ExpandableDescription
            text={item.description}
            className="mt-1.5 text-[13px] leading-[1.65] text-[var(--student-text-muted)] md:text-[12px] md:leading-[1.6]"
          />
          <Link
            href={item.href}
            className="mt-2.5 block"
            onClick={(event) => handlePostOpen(event)}
            onMouseEnter={handlePostNavigation}
            onTouchStart={handlePostNavigation}
          >
            <PdfPreview item={item} />
          </Link>

          {/* Badge */}
          <div className="mt-2.5">
            <BadgePill label={item.badge} tone={item.departmentTone} />
          </div>

          {/* Actions */}
          <div className="mt-1.5 flex items-center gap-2">
            <FeedAction
              icon={MessageCircle}
              label={item.comments}
              href={item.href}
              onClick={(event) =>
                handlePostOpen(event, { commentsActive: true })
              }
              onMouseEnter={handlePostNavigation}
              onTouchStart={handlePostNavigation}
            />
            <FeedAction icon={Repeat2} label={item.reposts} />
            <LocalLikeButton
              initialLabel={item.likes}
              initialLiked={Boolean(item.viewerLiked)}
              live={false}
              resourceId={item.id}
              viewerUserId={viewer.userId}
              className="group inline-flex min-w-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition-all duration-150 hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
              iconClassName="h-4 w-4"
            />
            <FeedAction icon={BarChart3} label={item.views} />
            <span className="flex-1" />
            <PostBookmarkButton
              initialBookmarked={Boolean(item.viewerBookmarked)}
              resourceId={item.id}
              className="group inline-flex min-w-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition-all duration-150 hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] disabled:opacity-70"
            />
            <FeedAction icon={ArrowUpFromLine} accent />
          </div>
        </div>
      </div>
      </article>
      <StudentResourceReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        resourceId={item.id}
        resourceTitle={item.title}
      />
    </>
  );
}

function EmptyFeed({ tab }: { tab: FeedTab["id"] }) {
  const message =
    tab === "across-universities"
      ? "No resources from other universities match your department yet."
      : "No resources are available for your university feed yet.";

  return (
    <div className="px-4 py-12 text-center sm:px-6 md:px-5">
      <div className="mx-auto max-w-sm rounded-2xl border border-dashed border-[var(--student-border)] bg-[var(--student-surface)] px-5 py-8">
        <BookOpenText
          className="mx-auto h-6 w-6 text-[var(--student-text-soft)]"
          strokeWidth={2.2}
        />
        <p className="mt-3 text-[14px] font-extrabold text-[var(--student-text)]">
          Nothing to show
        </p>
        <p className="mt-1.5 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
          {message}
        </p>
      </div>
    </div>
  );
}

function FeedCaughtUp({
  loading,
  onViewOlder,
  showingOlder,
}: {
  loading: boolean;
  onViewOlder: () => void;
  showingOlder: boolean;
}) {
  if (showingOlder) {
    return (
      <div className="px-4 py-6 text-center sm:px-6 md:px-5">
        <p className="text-[12px] font-semibold text-[var(--student-text-muted)]">
          No more older posts to show.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-6 md:px-5">
      <div className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 text-center">
        <BookOpenText
          className="mx-auto h-5 w-5 text-[var(--student-text-soft)]"
          strokeWidth={2.2}
        />
        <p className="mt-2 text-[13px] font-extrabold text-[var(--student-text)]">
          You&apos;re all caught up
        </p>
        <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
          You&apos;ve seen the latest matching resources.
        </p>
        <button
          type="button"
          onClick={onViewOlder}
          disabled={loading}
          className="mt-3 inline-flex h-9 items-center justify-center rounded-full bg-[var(--student-accent)] px-4 text-[12px] font-extrabold text-white transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Loading older posts" : "View older posts"}
        </button>
      </div>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="border-b border-[var(--student-border)] px-4 py-4 sm:px-6 md:px-5">
      <div className="flex gap-3 md:gap-4">
        <div className="h-10 w-10 shrink-0 rounded-full bg-[var(--student-surface-alt)] sm:h-11 sm:w-11 md:h-9 md:w-9" />
        <div className="min-w-0 flex-1 animate-pulse">
          <div className="flex items-center gap-2">
            <div className="h-3.5 w-28 rounded-full bg-[var(--student-surface-alt)]" />
            <div className="h-3 w-16 rounded-full bg-[var(--student-surface-alt)]" />
          </div>
          <div className="mt-3 h-4 w-4/5 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="mt-2 h-3 w-full rounded-full bg-[var(--student-surface-alt)]" />
          <div className="mt-1.5 h-3 w-2/3 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="mt-3 h-20 rounded-2xl bg-[var(--student-surface-alt)]" />
          <div className="mt-3 flex gap-2">
            <div className="h-5 w-16 rounded-full bg-[var(--student-surface-alt)]" />
            <div className="h-5 w-16 rounded-full bg-[var(--student-surface-alt)]" />
            <div className="h-5 w-16 rounded-full bg-[var(--student-surface-alt)]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function FeedSkeletonList({ count = 4 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <FeedSkeleton key={index} />
      ))}
    </>
  );
}

function FeedError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="px-4 py-10 text-center sm:px-6 md:px-5">
      <div className="mx-auto max-w-sm rounded-2xl border border-rose-200 bg-rose-50 px-5 py-6 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
        <p className="text-[13px] font-extrabold">Could not load this feed.</p>
        <p className="mt-1.5 text-[12px] leading-5">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-9 items-center justify-center rounded-full bg-rose-600 px-4 text-[12px] font-bold text-white transition hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

function UploadOptionsOverlay({
  error,
  onClose,
  onRetry,
  status,
}: {
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
  status: "loading" | "error";
}) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--student-app-bg)] md:items-center md:justify-center md:bg-slate-950/55 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 w-full flex-1 flex-col bg-[var(--student-app-bg)] md:max-w-[520px] md:flex-none md:overflow-hidden md:rounded-[24px] md:border md:border-white/15 md:shadow-[0_24px_80px_rgba(15,23,42,0.36)]">
        <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-100 px-4 dark:border-[var(--student-border)] md:px-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-[var(--student-text-muted)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text)]"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
          <p className="text-[13px] font-black text-slate-900 dark:text-white">
            Upload Resource
          </p>
          <span className="h-8 w-8" />
        </header>

        <div className="flex flex-1 items-center justify-center px-6 py-12 text-center">
          <div className="max-w-sm">
            {status === "loading" ? (
              <>
                <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-[var(--student-accent)] dark:border-white/15 dark:border-t-[var(--student-accent)]" />
                <p className="mt-4 text-[13px] font-black text-slate-900 dark:text-white">
                  Preparing upload
                </p>
                <p className="mt-1.5 text-[12px] font-semibold leading-5 text-slate-500 dark:text-[var(--student-text-muted)]">
                  Loading your courses and upload options.
                </p>
              </>
            ) : (
              <>
                <p className="text-[13px] font-black text-slate-900 dark:text-white">
                  Could not prepare upload
                </p>
                <p className="mt-1.5 text-[12px] font-semibold leading-5 text-slate-500 dark:text-[var(--student-text-muted)]">
                  {error ?? "Check your connection and try again."}
                </p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-[var(--student-accent)] px-5 text-[12.5px] font-black text-white transition hover:bg-[var(--student-accent-strong)]"
                >
                  Try again
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileFeedHeader({
  activeFeedTab,
  chromeHidden,
  onAccountOpen,
  onFeedTabChange,
  viewer,
}: {
  activeFeedTab: FeedTabId;
  chromeHidden: boolean;
  onAccountOpen: () => void;
  onFeedTabChange: (tab: FeedTabId) => void;
  viewer: StudentDashboardViewer;
}) {
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 bg-[var(--student-shell)] backdrop-blur-xl transition-transform duration-300 ease-out will-change-transform md:hidden ${
        chromeHidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="flex h-14 items-center justify-between gap-3 px-4 pt-1 md:hidden">
        <button
          type="button"
          onClick={onAccountOpen}
          aria-label="Open account menu"
          aria-haspopup="dialog"
          aria-controls="student-account-drawer"
          className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--student-app-bg)]"
        >
          <ViewerAvatar viewer={viewer} className="h-9 w-9 rounded-full" />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--student-app-bg)] bg-[var(--student-accent)]" />
        </button>

        <Link href="/student/home" className="text-[var(--student-text)]">
          <StudoraLogo compact className="h-8 w-auto" />
        </Link>

        <StudentNotificationsTrigger
          className="relative flex h-9 w-9 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] focus-visible:outline-none"
          iconClassName="h-5 w-5"
          dotClassName="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-[var(--student-app-bg)] bg-[var(--student-accent)]"
        />
      </div>

      <nav
        className="grid h-10 grid-cols-2 items-stretch px-2 md:hidden"
        aria-label="Feed filters"
      >
        {feedTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeFeedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFeedTabChange(tab.id)}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center justify-center gap-1.5 text-[12.5px] font-bold transition-colors ${
                active
                  ? "text-[var(--student-accent)]"
                  : "text-[var(--student-text-muted)] hover:text-[var(--student-text)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
              {tab.label}
              {active ? (
                <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-t-full bg-[var(--student-accent)]" />
              ) : null}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

function FeedRefreshBar({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  if (count <= 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[6.5rem] z-50 flex justify-center px-3 md:top-[4.75rem]">
      <button
        type="button"
        onClick={onClick}
        className="pointer-events-auto inline-flex h-7 max-w-[calc(100vw-2rem)] items-center justify-center gap-1.5 rounded-full bg-[var(--student-accent)] px-2.5 text-[10.5px] font-extrabold text-white shadow-[0_10px_28px_rgba(29,155,240,0.28)] ring-1 ring-white/20 transition hover:bg-[var(--student-accent-strong)] sm:h-8 sm:px-3 sm:text-[11px]"
      >
        <ArrowUpFromLine className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2.7} />
        Show {count === 1 ? "1 new post" : `${count} new posts`}
      </button>
    </div>
  );
}

function StudentFeedList({
  activeFeedItemId,
  activeFeedItems,
  activeFeedPage,
  activeFeedTab,
  loadMoreRef,
  onOpenPost,
  onRetry,
  onViewOlder,
  showUniversity,
  viewer,
}: {
  activeFeedItemId: string | null;
  activeFeedItems: StudentDashboardFeedItem[];
  activeFeedPage: FeedPageState;
  activeFeedTab: FeedTabId;
  loadMoreRef: RefObject<HTMLDivElement | null>;
  onOpenPost: (post: StudentPost, options?: { commentsActive?: boolean }) => void;
  onRetry: (mode: "append" | "replace") => void;
  onViewOlder: () => void;
  showUniversity: boolean;
  viewer: StudentDashboardViewer;
}) {
  const initialLoading =
    activeFeedPage.status === "loading" && activeFeedItems.length === 0;
  const loadingMore =
    activeFeedPage.status === "loading" && activeFeedItems.length > 0;

  return (
    <>
      {initialLoading ? (
        <FeedSkeletonList />
      ) : activeFeedPage.error && activeFeedItems.length === 0 ? (
        <FeedError
          message={activeFeedPage.error}
          onRetry={() => onRetry("replace")}
        />
      ) : activeFeedItems.length > 0 ? (
        activeFeedItems.map((item) => (
          <FeedCard
            key={`${activeFeedTab}-${item.href}`}
            active={activeFeedItemId === item.id}
            item={item}
            onOpenPost={onOpenPost}
            showUniversity={showUniversity}
            viewer={viewer}
          />
        ))
      ) : (
        <EmptyFeed tab={activeFeedTab} />
      )}
      {loadingMore ? <FeedSkeletonList count={2} /> : null}
      {activeFeedPage.error && activeFeedItems.length > 0 ? (
        <div className="px-4 py-4 sm:px-6 md:px-5">
          <button
            type="button"
            onClick={() => onRetry("append")}
            className="flex w-full items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
          >
            Retry loading more
          </button>
        </div>
      ) : null}
      {!activeFeedPage.error &&
      activeFeedPage.hasFetched &&
      activeFeedItems.length > 0 &&
      !activeFeedPage.nextCursor &&
      !loadingMore ? (
        <FeedCaughtUp
          loading={activeFeedPage.status === "loading"}
          onViewOlder={onViewOlder}
          showingOlder={activeFeedPage.showingOlder}
        />
      ) : null}
      <div ref={loadMoreRef} className="h-8" aria-hidden="true" />
    </>
  );
}

function StudentFeedColumn({
  activeFeedItemId,
  activeFeedItems,
  activeFeedPage,
  activeFeedTab,
  feedRef,
  loadMoreRef,
  newPostCount,
  onFeedTabChange,
  onOpenPost,
  onRefresh,
  onRetry,
  onUploadOpen,
  onViewOlder,
  showUniversity,
  viewer,
}: {
  activeFeedItemId: string | null;
  activeFeedItems: StudentDashboardFeedItem[];
  activeFeedPage: FeedPageState;
  activeFeedTab: FeedTabId;
  feedRef: RefObject<HTMLDivElement | null>;
  loadMoreRef: RefObject<HTMLDivElement | null>;
  newPostCount: number;
  onFeedTabChange: (tab: FeedTabId) => void;
  onOpenPost: (post: StudentPost, options?: { commentsActive?: boolean }) => void;
  onRefresh: () => void;
  onRetry: (mode: "append" | "replace") => void;
  onUploadOpen: () => void;
  onViewOlder: () => void;
  showUniversity: boolean;
  viewer: StudentDashboardViewer;
}) {
  return (
    <section
      ref={feedRef}
      className="relative min-w-0 flex-1 md:h-full md:overflow-y-auto md:border-x md:border-[var(--student-border)] md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden"
    >
      <FeedRefreshBar count={newPostCount} onClick={onRefresh} />
      <DesktopFeedTabs
        activeFeedTab={activeFeedTab}
        onFeedTabChange={onFeedTabChange}
      />
      <DesktopComposer onUploadOpen={onUploadOpen} viewer={viewer} />
      <StudentFeedList
        activeFeedItemId={activeFeedItemId}
        activeFeedItems={activeFeedItems}
        activeFeedPage={activeFeedPage}
        activeFeedTab={activeFeedTab}
        loadMoreRef={loadMoreRef}
        onOpenPost={onOpenPost}
        onRetry={onRetry}
        onViewOlder={onViewOlder}
        showUniversity={showUniversity}
        viewer={viewer}
      />
    </section>
  );
}

function UploadLayer({
  onClose,
  onRetry,
  uploadOpen,
  uploadOptions,
}: {
  onClose: () => void;
  onRetry: () => void;
  uploadOpen: boolean;
  uploadOptions: UploadOptionsState;
}) {
  if (!uploadOpen) return null;

  if (uploadOptions.status === "ready") {
    return (
      <StudentDashboardUploadClient
        courses={uploadOptions.courses}
        onClose={onClose}
      />
    );
  }

  return (
    <UploadOptionsOverlay
      error={uploadOptions.error}
      onClose={onClose}
      onRetry={onRetry}
      status={uploadOptions.status === "error" ? "error" : "loading"}
    />
  );
}

function PostOverlay({
  onClose,
  selectedPost,
}: {
  onClose: () => void;
  selectedPost: SelectedPostState | null;
}) {
  if (!selectedPost) return null;

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-[var(--student-app-bg)] md:absolute md:inset-0 md:overflow-hidden md:bg-[var(--student-app-bg)]">
      <div className="h-full min-h-full animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)]">
        <StudentPostPage
          key={selectedPost.post.id}
          initialCommentsActive={selectedPost.commentsActive}
          initialPost={selectedPost.post}
          mode="overlay"
          onClose={onClose}
          postId={selectedPost.post.id}
        />
      </div>
    </div>
  );
}

function useStudentUploadOptions({
  activeFeedTab,
  getFeedScrollTop,
  lastScrollTopRef,
  scrollByTabRef,
  setFeedScrollTop,
}: {
  activeFeedTab: FeedTabId;
  getFeedScrollTop: () => number;
  lastScrollTopRef: MutableRefObject<number>;
  scrollByTabRef: MutableRefObject<Record<FeedTabId, number>>;
  setFeedScrollTop: (scrollTop: number) => void;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadOptions, setUploadOptions] = useState<UploadOptionsState>({
    courses: null,
    error: null,
    status: "idle",
  });

  const openUpload = useCallback(() => {
    const currentScrollTop = getFeedScrollTop();

    scrollByTabRef.current[activeFeedTab] = currentScrollTop;
    lastScrollTopRef.current = currentScrollTop;
    setUploadOpen(true);

    if (uploadOptions.status === "ready" || uploadOptions.status === "loading") {
      return;
    }

    setUploadOptions({ courses: null, error: null, status: "loading" });
    void clientRateLimitedFetch(
      "/api/student/resource-upload-options",
      { method: "GET" },
      {
        key: "student-resource-upload-options",
        limit: 10,
        minIntervalMs: 500,
        windowMs: 60_000,
      },
    )
      .then(async (response) => {
        const payload = (await response.json().catch(() => ({}))) as {
          courses?: StudentResourceUploadCourseOption[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(payload.error ?? "Could not load upload options.");
        }

        setUploadOptions({
          courses: payload.courses ?? [],
          error: null,
          status: "ready",
        });
      })
      .catch((error) => {
        setUploadOptions({
          courses: null,
          error:
            error instanceof Error
              ? error.message
              : "Could not load upload options.",
          status: "error",
        });
      });
  }, [
    activeFeedTab,
    getFeedScrollTop,
    lastScrollTopRef,
    scrollByTabRef,
    uploadOptions.status,
  ]);

  const closeUpload = useCallback(() => {
    const storedScrollTop =
      scrollByTabRef.current[activeFeedTab] ?? lastScrollTopRef.current;

    setUploadOpen(false);
    window.requestAnimationFrame(() => {
      setFeedScrollTop(storedScrollTop);
    });
  }, [activeFeedTab, lastScrollTopRef, scrollByTabRef, setFeedScrollTop]);

  return {
    closeUpload,
    openUpload,
    uploadOpen,
    uploadOptions,
  };
}

function useStudentFeedScroll({
  activeFeedItems,
  activeFeedPage,
  activeFeedTab,
  feedRef,
  lastScrollTopRef,
  loadFeedPage,
  loadMoreRef,
  persistFeedSession,
  scrollByTabRef,
  setActiveFeedItemId,
  storedFeedSessionRef,
}: {
  activeFeedItems: StudentDashboardFeedItem[];
  activeFeedPage: FeedPageState;
  activeFeedTab: FeedTabId;
  feedRef: RefObject<HTMLDivElement | null>;
  lastScrollTopRef: MutableRefObject<number>;
  loadFeedPage: (tab: FeedTabId, mode: "append" | "replace") => Promise<void>;
  loadMoreRef: RefObject<HTMLDivElement | null>;
  persistFeedSession: (mode?: "immediate" | "throttled") => void;
  scrollByTabRef: MutableRefObject<Record<FeedTabId, number>>;
  setActiveFeedItemId: (value: string | null | ((current: string | null) => string | null)) => void;
  storedFeedSessionRef: MutableRefObject<StoredFeedSession | null>;
}) {
  const accumulatedDeltaRef = useRef(0);
  const chromeHiddenRef = useRef(false);
  const restoredScrollRef = useRef(false);
  const [chromeHidden, setChromeHidden] = useState(false);

  const getFeedScrollTarget = useCallback(() => {
    const feedElement = feedRef.current;
    if (!feedElement) return null;

    if (window.innerWidth >= 768) return feedElement;

    return feedElement.closest("main") ?? window;
  }, [feedRef]);

  const getFeedScrollTop = useCallback(() => {
    const scrollTarget = getFeedScrollTarget();
    if (!scrollTarget) return 0;

    return scrollTarget instanceof Window
      ? scrollTarget.scrollY
      : scrollTarget.scrollTop;
  }, [getFeedScrollTarget]);

  const setFeedScrollTop = useCallback(
    (scrollTop: number) => {
      const scrollTarget = getFeedScrollTarget();
      if (!scrollTarget) return;

      scrollTarget.scrollTo({ top: scrollTop, left: 0, behavior: "auto" });
      lastScrollTopRef.current = scrollTop;
    },
    [getFeedScrollTarget, lastScrollTopRef],
  );

  useEffect(() => {
    const feedElement = feedRef.current;
    const storedSession = storedFeedSessionRef.current;

    if (!feedElement || !storedSession || restoredScrollRef.current) return;

    const storedScrollTop =
      storedSession.scrollByTab?.[activeFeedTab] ??
      (storedSession.activeFeedTab === activeFeedTab ? storedSession.scrollTop : 0);

    if (activeFeedItems.length === 0 || storedScrollTop <= 0) return;

    const frameId = window.requestAnimationFrame(() => {
      setFeedScrollTop(storedScrollTop);
      restoredScrollRef.current = true;
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [
    activeFeedItems.length,
    activeFeedTab,
    feedRef,
    setFeedScrollTop,
    storedFeedSessionRef,
  ]);

  useEffect(() => {
    const feedElement = feedRef.current;
    if (!feedElement) return;

    const isMd = () => window.innerWidth >= 768;
    const getMobileScrollTarget = () => feedElement.closest("main") ?? window;
    const getActiveScrollTarget = () =>
      isMd() ? feedElement : getMobileScrollTarget();
    const getScrollTop = () => {
      const scrollTarget = getActiveScrollTarget();

      return scrollTarget instanceof Window
        ? scrollTarget.scrollY
        : scrollTarget.scrollTop;
    };
    const getScrollProgress = () => {
      const scrollTarget = getActiveScrollTarget();
      const scrollTop =
        scrollTarget instanceof Window ? scrollTarget.scrollY : scrollTarget.scrollTop;
      const scrollHeight =
        scrollTarget instanceof Window
          ? document.documentElement.scrollHeight
          : scrollTarget.scrollHeight;
      const clientHeight =
        scrollTarget instanceof Window ? window.innerHeight : scrollTarget.clientHeight;
      const availableScroll = scrollHeight - clientHeight;

      return availableScroll > 0 ? scrollTop / availableScroll : 0;
    };

    const syncMobileNav = (hidden: boolean) => {
      if (chromeHiddenRef.current === hidden) return;
      chromeHiddenRef.current = hidden;
      setChromeHidden(hidden);
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", { detail: { hidden } }),
      );
    };

    const handleScroll = () => {
      const currentScrollTop = getScrollTop();
      const delta = currentScrollTop - lastScrollTopRef.current;

      if (currentScrollTop < 24) {
        accumulatedDeltaRef.current = 0;
        syncMobileNav(false);
      } else if (Math.abs(delta) > 0) {
        const directionChanged =
          (delta > 0 && accumulatedDeltaRef.current < 0) ||
          (delta < 0 && accumulatedDeltaRef.current > 0);
        accumulatedDeltaRef.current = directionChanged
          ? delta
          : accumulatedDeltaRef.current + delta;

        if (accumulatedDeltaRef.current > 28) {
          syncMobileNav(true);
          accumulatedDeltaRef.current = 0;
        } else if (accumulatedDeltaRef.current < -28) {
          syncMobileNav(false);
          accumulatedDeltaRef.current = 0;
        }
      }

      lastScrollTopRef.current = Math.max(currentScrollTop, 0);
      scrollByTabRef.current[activeFeedTab] = lastScrollTopRef.current;

      if (
        getScrollProgress() > 0.5 &&
        activeFeedPage.nextCursor &&
        activeFeedPage.status !== "loading"
      ) {
        void loadFeedPage(activeFeedTab, "append");
      }

      persistFeedSession("throttled");
    };

    const mobileScrollTarget = getMobileScrollTarget();

    lastScrollTopRef.current = getScrollTop();
    feedElement.addEventListener("scroll", handleScroll, { passive: true });
    mobileScrollTarget.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    return () => {
      feedElement.removeEventListener("scroll", handleScroll);
      mobileScrollTarget.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      syncMobileNav(false);
    };
  }, [
    activeFeedPage.nextCursor,
    activeFeedPage.status,
    activeFeedTab,
    feedRef,
    lastScrollTopRef,
    loadFeedPage,
    persistFeedSession,
    scrollByTabRef,
  ]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const feedElement = feedRef.current;

    if (
      !sentinel ||
      !activeFeedPage.nextCursor ||
      activeFeedPage.status === "loading"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadFeedPage(activeFeedTab, "append");
        }
      },
      {
        root: window.innerWidth >= 768 ? feedElement : null,
        rootMargin: "480px 0px",
      },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    activeFeedPage.nextCursor,
    activeFeedPage.status,
    activeFeedTab,
    feedRef,
    loadFeedPage,
    loadMoreRef,
  ]);

  useEffect(() => {
    const feedElement = feedRef.current;
    const cards = Array.from(
      feedElement?.querySelectorAll<HTMLElement>("[data-feed-item-id]") ?? [],
    );

    if (cards.length === 0) {
      setActiveFeedItemId(null);
      return;
    }

    const ratios = new Map<string, number>();
    const setMostVisibleCard = () => {
      let nextId = cards[0]?.dataset.feedItemId ?? null;
      let bestRatio = -1;

      for (const card of cards) {
        const id = card.dataset.feedItemId;
        if (!id) continue;

        const ratio = ratios.get(id) ?? 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          nextId = id;
        }
      }

      setActiveFeedItemId((current) => (current === nextId ? current : nextId));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.feedItemId;
          if (id) ratios.set(id, entry.intersectionRatio);
        }

        setMostVisibleCard();
      },
      {
        root: window.innerWidth >= 768 ? feedElement : null,
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    for (const card of cards) {
      const id = card.dataset.feedItemId;
      if (id) ratios.set(id, 0);
      observer.observe(card);
    }

    setMostVisibleCard();

    return () => observer.disconnect();
  }, [activeFeedItems, activeFeedTab, feedRef, setActiveFeedItemId]);

  return {
    chromeHidden,
    getFeedScrollTop,
    setFeedScrollTop,
  };
}

export function StudentDashboardFeedClient({
  initialFeed,
  viewer,
}: {
  initialFeed?: FeedApiResponse;
  viewer: StudentDashboardViewer;
}) {
  const accountDrawer = useStudentAccountDrawer();
  const feedSessionKey = getFeedSessionKey(viewer.userId);
  const storedFeedSessionRef = useRef<StoredFeedSession | null>(null);
  const [activeFeedTab, setActiveFeedTab] = useState<FeedTabId>(
    "my-university",
  );
  const [feedPages, setFeedPages] = useState<Record<FeedTabId, FeedPageState>>(
    () => getEmptyFeedPages(initialFeed),
  );
  const [rightRail, setRightRail] = useState<StudentDashboardRightRailData | null>(
    null,
  );
  const [activeFeedItemId, setActiveFeedItemId] = useState<string | null>(
    initialFeed?.items[0]?.id ?? null,
  );
  const [selectedPost, setSelectedPost] = useState<SelectedPostState | null>(
    null,
  );
  const [pendingRefresh, setPendingRefresh] = useState<FeedApiResponse | null>(
    null,
  );
  const activeFeedPage = feedPages[activeFeedTab];
  const acrossUniversitiesFeedPage = feedPages["across-universities"];
  const activeFeedItems = activeFeedPage.items;
  const pendingRefreshCount = pendingRefresh
    ? Math.max(
        1,
        (() => {
          const currentFirstId = activeFeedItems[0]?.id;
          if (!currentFirstId) return pendingRefresh.items.length;

          const currentFirstIndex = pendingRefresh.items.findIndex(
            (item) => item.id === currentFirstId,
          );

          return currentFirstIndex > 0
            ? currentFirstIndex
            : pendingRefresh.items.length;
        })(),
      )
    : 0;
  const showUniversity = activeFeedTab === "across-universities";

  const feedRef = useRef<HTMLDivElement>(null);
  const activeFeedTabRef = useRef(activeFeedTab);
  const feedPagesRef = useRef(feedPages);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const inFlightFeedRequestsRef = useRef<Set<string>>(new Set());
  const lastScrollTopRef = useRef(0);
  const storageWriteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const scrollByTabRef = useRef<Record<FeedTabId, number>>({
    "across-universities":
      storedFeedSessionRef.current?.scrollByTab?.["across-universities"] ?? 0,
    "my-university":
      storedFeedSessionRef.current?.scrollByTab?.["my-university"] ??
      (storedFeedSessionRef.current?.activeFeedTab === "my-university"
        ? storedFeedSessionRef.current.scrollTop
        : 0),
  });
  activeFeedTabRef.current = activeFeedTab;
  feedPagesRef.current = feedPages;

  const persistFeedSession = useCallback(
    (mode: "immediate" | "throttled" = "throttled") => {
      const write = () => {
        storageWriteTimeoutRef.current = null;
        writeStoredFeedSession(feedSessionKey, {
          activeFeedTab: activeFeedTabRef.current,
          feedPages: feedPagesRef.current,
          scrollByTab: scrollByTabRef.current,
          scrollTop: lastScrollTopRef.current,
        });
      };

      if (mode === "immediate") {
        if (storageWriteTimeoutRef.current) {
          clearTimeout(storageWriteTimeoutRef.current);
          storageWriteTimeoutRef.current = null;
        }
        write();
        return;
      }

      if (!storageWriteTimeoutRef.current) {
        storageWriteTimeoutRef.current = setTimeout(write, 300);
      }
    },
    [feedSessionKey],
  );

  useEffect(() => {
    const storedSession = readStoredFeedSession(feedSessionKey);
    if (!storedSession) return;

    storedFeedSessionRef.current = storedSession;
    scrollByTabRef.current = {
      "across-universities":
        storedSession.scrollByTab?.["across-universities"] ?? 0,
      "my-university":
        storedSession.scrollByTab?.["my-university"] ??
        (storedSession.activeFeedTab === "my-university"
          ? storedSession.scrollTop
          : 0),
    };
    lastScrollTopRef.current = storedSession.scrollTop;
    setActiveFeedTab(storedSession.activeFeedTab);
    setFeedPages(storedSession.feedPages);
  }, [feedSessionKey]);

  useEffect(
    () => () => {
      if (storageWriteTimeoutRef.current) {
        clearTimeout(storageWriteTimeoutRef.current);
      }
    },
    [],
  );

  const loadFeedPage = useCallback(
    async (
      tab: FeedTabId,
      mode: "append" | "replace",
      options: { includeSeen?: boolean } = {},
    ) => {
      const current = feedPagesRef.current[tab];
      const includeSeen = Boolean(options.includeSeen);
      const cursor =
        mode === "append"
          ? includeSeen
            ? current.nextCursor ?? current.items.at(-1)?.id ?? null
            : current.nextCursor
          : null;
      const requestKey = `${tab}:${mode}:${includeSeen ? "seen" : "fresh"}:${cursor ?? "first"}`;

      if (current.status === "loading") return;
      if (mode === "append" && !cursor && !includeSeen) return;
      if (inFlightFeedRequestsRef.current.has(requestKey)) return;

      inFlightFeedRequestsRef.current.add(requestKey);

      setFeedPages((pages) => ({
        ...pages,
        [tab]: {
          ...pages[tab],
          error: null,
          status: "loading",
        },
      }));

      try {
        const params = new URLSearchParams({ limit: "12", tab });
        if (mode === "append" && cursor) {
          params.set("cursor", cursor);
        }
        if (includeSeen) {
          params.set("includeSeen", "1");
        }

        const response = await clientRateLimitedFetch(
          `/api/student/home-feed?${params.toString()}`,
          {
            cache: "no-store",
          },
          {
            dedupe: true,
            key: `student-home-feed:${requestKey}`,
            limit: 18,
            minIntervalMs: 200,
            windowMs: 10_000,
          },
        );

        if (!response.ok) {
          throw new Error("The latest resources could not be fetched.");
        }

        const payload = (await response.json()) as FeedApiResponse;

        setFeedPages((pages) => ({
          ...pages,
          [tab]: {
            error: null,
            hasFetched: true,
            showingOlder: includeSeen || (mode === "append" && pages[tab].showingOlder),
            items:
              mode === "append"
                ? dedupeFeedItems([...pages[tab].items, ...payload.items])
                : dedupeFeedItems(payload.items),
            nextCursor: payload.nextCursor,
            status: "ready",
          },
        }));
      } catch (error) {
        setFeedPages((pages) => ({
          ...pages,
          [tab]: {
            ...pages[tab],
            error:
              error instanceof Error
                ? error.message
                : "The latest resources could not be fetched.",
            hasFetched: true,
            status: "ready",
          },
        }));
      } finally {
        inFlightFeedRequestsRef.current.delete(requestKey);
      }
    },
    [],
  );

  const { chromeHidden, getFeedScrollTop, setFeedScrollTop } =
    useStudentFeedScroll({
      activeFeedItems,
      activeFeedPage,
      activeFeedTab,
      feedRef,
      lastScrollTopRef,
      loadFeedPage,
      loadMoreRef,
      persistFeedSession,
      scrollByTabRef,
      setActiveFeedItemId,
      storedFeedSessionRef,
    });

  useStudentFeedImpressionTracking({
    activeFeedItems,
    activeFeedTab,
    feedRef,
  });

  const { closeUpload, openUpload, uploadOpen, uploadOptions } =
    useStudentUploadOptions({
      activeFeedTab,
      getFeedScrollTop,
      lastScrollTopRef,
      scrollByTabRef,
      setFeedScrollTop,
    });

  const openPost = useCallback(
    (post: StudentPost, options?: { commentsActive?: boolean }) => {
      const currentScrollTop = getFeedScrollTop();
      const commentsActive = Boolean(options?.commentsActive);

      scrollByTabRef.current[activeFeedTab] = currentScrollTop;
      lastScrollTopRef.current = currentScrollTop;
      writeStudentPostSnapshot(post);
      setSelectedPost({
        commentsActive,
        post,
      });

      if (commentsActive) {
        const params = new URLSearchParams({ resourceId: post.id });

        void clientRateLimitedFetch(
          `/api/student/comments?${params.toString()}`,
          { cache: "no-store" },
          {
            dedupe: true,
            key: `student-comments:${post.id}`,
            limit: 80,
            minIntervalMs: 0,
            windowMs: 10_000,
          },
        )
          .then(async (response) => {
            const payload = (await response.json().catch(() => null)) as {
              comments?: StudentPostComment[];
            } | null;

            if (response.ok && payload?.comments) {
              writeStudentCommentsSnapshot(post.id, payload.comments);
            }
          })
          .catch(() => {});
      }
    },
    [activeFeedTab, getFeedScrollTop],
  );

  const closePost = useCallback(() => {
    const storedScrollTop =
      scrollByTabRef.current[activeFeedTab] ?? lastScrollTopRef.current;

    setSelectedPost(null);
    window.requestAnimationFrame(() => {
      setFeedScrollTop(storedScrollTop);
    });
  }, [activeFeedTab, setFeedScrollTop]);

  const handleFeedTabChange = useCallback(
    (tab: FeedTabId) => {
      if (tab === activeFeedTab) return;

      scrollByTabRef.current[activeFeedTab] = getFeedScrollTop();
      setPendingRefresh(null);
      setActiveFeedTab(tab);
      window.requestAnimationFrame(() => {
        setFeedScrollTop(scrollByTabRef.current[tab] ?? 0);
      });
    },
    [activeFeedTab, getFeedScrollTop, setFeedScrollTop],
  );

  useEffect(() => {
    if (!activeFeedPage.hasFetched && activeFeedPage.status === "idle") {
      void loadFeedPage(activeFeedTab, "replace");
    }
  }, [activeFeedPage.hasFetched, activeFeedPage.status, activeFeedTab, loadFeedPage]);

  const checkForFreshFeed = useCallback(async () => {
    const tab = activeFeedTabRef.current;
    const currentFirstId = feedPagesRef.current[tab].items[0]?.id;
    if (!currentFirstId) return;

    try {
      const params = new URLSearchParams({ limit: "12", tab });
      const response = await clientRateLimitedFetch(
        `/api/student/home-feed?${params.toString()}`,
        { cache: "no-store" },
        {
          dedupe: true,
          key: `student-home-feed-refresh:${tab}`,
          limit: 6,
          minIntervalMs: 8_000,
          windowMs: 60_000,
        },
      );

      if (!response.ok) return;

      const payload = (await response.json()) as FeedApiResponse;
      const nextFirstId = payload.items[0]?.id;

      if (nextFirstId && nextFirstId !== currentFirstId) {
        setPendingRefresh(payload);
      }
    } catch {
      // Refresh checks are secondary; normal feed loading still handles errors.
    }
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void checkForFreshFeed();
    }, 60_000);

    return () => window.clearInterval(interval);
  }, [checkForFreshFeed]);

  const applyPendingRefresh = useCallback(() => {
    if (!pendingRefresh) return;

    setFeedPages((pages) => ({
      ...pages,
      [activeFeedTab]: {
        error: null,
        hasFetched: true,
        showingOlder: false,
        items: dedupeFeedItems(pendingRefresh.items),
        nextCursor: pendingRefresh.nextCursor,
        status: "ready",
      },
    }));
    setPendingRefresh(null);
    window.requestAnimationFrame(() => {
      setFeedScrollTop(0);
    });
  }, [activeFeedTab, pendingRefresh, setFeedScrollTop]);

  const handleViewOlderPosts = useCallback(() => {
    void loadFeedPage(activeFeedTab, "append", { includeSeen: true });
  }, [activeFeedTab, loadFeedPage]);

  useEffect(() => {
    let cancelled = false;

    async function loadRightRail() {
      try {
        const response = await clientRateLimitedFetch(
          "/api/student/home-right-rail",
          {
            cache: "no-store",
          },
          {
            dedupe: true,
            key: "student-home-right-rail",
            limit: 6,
            minIntervalMs: 500,
            windowMs: 30_000,
          },
        );
        const payload = (await response.json().catch(() => null)) as {
          rightRail?: StudentDashboardRightRailData;
        } | null;

        if (!response.ok || !payload?.rightRail || cancelled) return;

        setRightRail(payload.rightRail);
      } catch {
        // The right rail is secondary; keep the main feed interactive if it fails.
      }
    }

    const schedule = (callback: IdleRequestCallback): number | ReturnType<typeof setTimeout> =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(callback, { timeout: 1800 })
        : globalThis.setTimeout(
            () => callback({ didTimeout: false, timeRemaining: () => 0 }),
            250,
          );
    const cancel = (handle: number | ReturnType<typeof setTimeout>) => {
      if ("cancelIdleCallback" in window) {
        window.cancelIdleCallback(handle as number);
        return;
      }

      globalThis.clearTimeout(handle);
    };
    const handle = schedule(() => {
      void loadRightRail();
    });

    return () => {
      cancelled = true;
      cancel(handle);
    };
  }, []);

  useEffect(() => {
    const schedule = (callback: IdleRequestCallback): number | ReturnType<typeof setTimeout> =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(callback)
        : globalThis.setTimeout(
            () => callback({ didTimeout: false, timeRemaining: () => 0 }),
            1,
          );
    const cancel = (handle: number | ReturnType<typeof setTimeout>) => {
      if ("cancelIdleCallback" in window) {
        window.cancelIdleCallback(handle as number);
        return;
      }

      globalThis.clearTimeout(handle);
    };
    const handle = schedule(() => {
      const page = feedPagesRef.current["across-universities"];
      if (!page.hasFetched && page.status === "idle") {
        void loadFeedPage("across-universities", "replace");
      }
    });

    return () => cancel(handle);
  }, [
    acrossUniversitiesFeedPage.hasFetched,
    acrossUniversitiesFeedPage.status,
    loadFeedPage,
  ]);

  useEffect(() => {
    persistFeedSession("immediate");
  }, [activeFeedTab, feedPages, persistFeedSession]);

  return (
    <div className="relative bg-[var(--student-app-bg)] pb-[7rem] md:flex md:h-full md:pb-0 md:flex-col md:overflow-hidden">
      {/* ── MOBILE HEADER ─────────────────────────────────────────────── */}
      <MobileFeedHeader
        activeFeedTab={activeFeedTab}
        chromeHidden={chromeHidden}
        onAccountOpen={accountDrawer.open}
        onFeedTabChange={handleFeedTabChange}
        viewer={viewer}
      />

      {/* ── BODY ──────────────────────────────────────────────────────── */}
      <div className="pt-[96px] md:flex md:min-h-0 md:flex-1 md:overflow-hidden md:pt-0">
        <div className="md:mx-auto md:flex md:h-full md:w-full md:max-w-[1180px] xl:max-w-[1280px]">

          <StudentFeedColumn
            activeFeedItemId={activeFeedItemId}
            activeFeedItems={activeFeedItems}
            activeFeedPage={activeFeedPage}
            activeFeedTab={activeFeedTab}
            feedRef={feedRef}
            loadMoreRef={loadMoreRef}
            newPostCount={selectedPost ? 0 : pendingRefreshCount}
            onFeedTabChange={handleFeedTabChange}
            onOpenPost={openPost}
            onRefresh={applyPendingRefresh}
            onRetry={(mode) => void loadFeedPage(activeFeedTab, mode)}
            onUploadOpen={openUpload}
            onViewOlder={handleViewOlderPosts}
            showUniversity={showUniversity}
            viewer={viewer}
          />

          {/* RIGHT RAIL */}
          {rightRail ? <DesktopRightRail rightRail={rightRail} /> : <DesktopRightRailSkeleton />}
        </div>
      </div>

      {/* ── FAB (mobile) ──────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={openUpload}
        aria-label="Create or upload resource"
        className="fixed bottom-[5.65rem] right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--student-accent)] text-white shadow-[0_12px_28px_rgba(29,155,240,0.32)] transition-all duration-200 hover:scale-105 hover:bg-[var(--student-accent-strong)] active:scale-95 md:hidden"
      >
        <SquarePen className="h-5 w-5" strokeWidth={2.7} />
      </button>

      <UploadLayer
        onClose={closeUpload}
        onRetry={openUpload}
        uploadOpen={uploadOpen}
        uploadOptions={uploadOptions}
      />

      <PostOverlay onClose={closePost} selectedPost={selectedPost} />
    </div>
  );
}
