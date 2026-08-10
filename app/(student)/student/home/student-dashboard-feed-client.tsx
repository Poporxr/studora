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
  Drone,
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
  Copy,
} from "lucide-react";

import { DefaultImage } from "../_components/default-image";
import { ExpandableDescription } from "../_components/expandable-description";
import { LocalLikeButton } from "../_components/local-like-button";
import { PostBookmarkButton } from "../_components/post-bookmark-button";
import { useStudentAccountDrawer } from "../_components/student-account-drawer";
import { StudentNotificationsTrigger } from "../_components/student-notifications";
import { StudentResourceReportDialog } from "../_components/student-resource-report-dialog";
import { useStudentMobileNavVisibility } from "../_components/use-student-mobile-nav-visibility";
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
import { useToast } from "@/components/providers/toast-provider";
import type { StudentResourceUploadCourseOption } from "@/lib/student-resource-upload-options";
import { StudentDocumentThumbnail } from "../_components/student-document-thumbnail";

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

type CreatePostKind = "TEXT" | "POLL" | "QUIZ";

function PostOverlayLoading() {
  return (
    <div className="flex min-h-full w-full items-center justify-center bg-[#f5f5f5] dark:bg-[#0d0d0d]">
      <div className="w-full max-w-[640px] animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)] bg-white px-5 py-6 shadow-[0_2px_10px_rgba(0,0,0,0.06)] md:min-h-full md:border-x md:border-slate-200/80 dark:bg-[#111] dark:md:border-white/[0.06]">
        <div className="flex items-center justify-between">
          <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="h-4 w-16 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
        </div>
        <div className="mt-8 flex gap-3">
          <div className="h-11 w-11 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="h-4 w-2/3 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="h-6 w-full rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="h-24 rounded-2xl bg-slate-100 dark:bg-white/[0.06]" />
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
  fileUrl: string | null;
  href: string;
  isPdf: boolean;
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
  thumbnailUrl?: string | null;
  kind: "RESOURCE" | "TEXT" | "POLL" | "QUIZ";
  mediaUrl?: string | null;
  pollOptions?: { id: string; text: string; voteCount: number }[];
  quizOptions?: { id: string; text: string; answerCount: number }[];
  viewerPollVoteOptionId?: string | null;
  viewerQuizAnswer?: {
    correctOptionId: string | null;
    isCorrect: boolean;
    optionId: string;
  } | null;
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
  academic?: {
    department: string;
    level: string;
    university: string;
  };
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
      : items.length > 0 ? "ready" : "idle",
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
  const visibleTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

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

// ── Tone config — kept for dept avatar colors ────────────────────────────────
const toneConfig: Record<
  StudentDashboardFeedItem["departmentTone"],
  { avatar: string; badge: string }
> = {
  amber: {
    avatar: "bg-amber-500 text-white",
    badge: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  },
  blue: {
    avatar: "bg-blue-600 text-white",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  },
  emerald: {
    avatar: "bg-emerald-600 text-white",
    badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  rose: {
    avatar: "bg-rose-500 text-white",
    badge: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
  },
  violet: {
    avatar: "bg-violet-600 text-white",
    badge: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
  },
};

// ── Feed action button //
function FeedAction({
  icon: Icon,
  label,
  accent,
  href,
  className: customClassName,
  onClick,
  onMouseEnter,
  onTouchStart,
}: {
  icon: LucideIcon;
  label?: string;
  accent?: boolean;
  href?: string;
  className?: string;
  onClick?: (
    event: ReactMouseEvent<HTMLAnchorElement | HTMLButtonElement>,
  ) => void;
  onMouseEnter?: () => void;
  onTouchStart?: (event: ReactTouchEvent<HTMLAnchorElement>) => void;
}) {
  const baseClass = `group inline-flex min-w-0 items-center gap-1 rounded-full px-2 py-1.5 text-[12px] font-semibold transition-all duration-150`;
  const colorClass = customClassName || (
    accent
      ? "text-[var(--student-accent)] hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent-strong)]"
      : "text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
  );
  const className = `${baseClass} ${colorClass}`;
  const content = (
    <>
      <Icon
        className="h-[15px] w-[15px] shrink-0 transition-transform duration-150 group-hover:scale-110"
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
    <button type="button" className={className} onClick={onClick}>
      {content}
    </button>
  );
}

// ── Dept avatar ───────────────────────────────────────────────────────────────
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
          width={40}
          height={40}
          className="h-10 w-10 rounded-full object-cover transition-transform duration-150 hover:scale-105"
          unoptimized
        />
      </Link>
    );
  }

  return (
    <Link
      href={item.authorProfileHref}
      aria-label={`Open ${item.author} profile`}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-black transition-transform duration-150 hover:scale-105 ${toneConfig[item.departmentTone].avatar}`}
    >
      {item.departmentInitials}
    </Link>
  );
}

// ── PDF preview card ──────────────────────────────────────────────────────────
function PdfPreview({ item }: { item: StudentDashboardFeedItem }) {
  return (
    <div className="mt-3">
      <StudentDocumentThumbnail
        fileUrl={item.fileUrl}
        thumbnailUrl={item.thumbnailUrl}
        fileType={item.category || (item.isPdf ? "PDF" : "Document")}
        title={`${item.title}${item.isPdf ? '.pdf' : ''}`}
        fileSize={item.fileSize}
        pages={item.pages}
        variant="feed"
      />
    </div>
  );
}

// ── Badge pill ────────────────────────────────────────────────────────────────
function BadgePill({ label }: { label: string; tone: StudentDashboardFeedItem["departmentTone"] }) {
  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
      {label}
    </span>
  );
}

const untitledPostTitle = "Untitled post";

function buildQuizSagePrompt(item: StudentDashboardFeedItem) {
  const options = item.quizOptions ?? [];
  const optionsList = options
    .map((option, index) => `${index + 1}. ${option.text}`)
    .join("\n");
  const answer = item.viewerQuizAnswer;

  if (answer) {
    const correctOption = options.find((option) => option.id === answer.correctOptionId);
    const myOption = options.find((option) => option.id === answer.optionId);
    return [
      `Explain this quiz question:\n\n"${item.title}"`,
      `Options:\n${optionsList}`,
      `The correct answer is: ${correctOption?.text ?? "unknown"}.`,
      `I answered: ${myOption?.text ?? "unknown"} (${answer.isCorrect ? "correct" : "incorrect"}).`,
      "Can you explain why?",
    ].join("\n\n");
  }

  return [
    "Help me reason through this quiz question. Do not give away the answer yet.",
    `"${item.title}"`,
    `Options:\n${optionsList}`,
  ].join("\n\n");
}

function FeedTextPostContent({ item }: { item: StudentDashboardFeedItem }) {
  const hasVisibleTitle = item.title && item.title !== untitledPostTitle;

  return (
    <>
      {hasVisibleTitle ? (
        <h2 className="mt-2 text-[14px] font-black leading-snug tracking-tight text-slate-900 dark:text-slate-100">
          {item.title}
        </h2>
      ) : null}
      {item.description ? (
        <ExpandableDescription
          text={item.description}
          className={`${hasVisibleTitle ? "mt-1" : "mt-2"} text-[13px] leading-[1.6] text-slate-700 dark:text-slate-300`}
        />
      ) : null}
      {item.mediaUrl ? (
        <div className="mt-3 overflow-hidden rounded-[16px] border border-slate-200/80 bg-slate-100 dark:border-white/[0.06] dark:bg-white/[0.04]">
          <Image
            src={item.mediaUrl}
            alt={item.title || "Post media"}
            width={720}
            height={420}
            className="max-h-[360px] w-full object-cover"
            unoptimized
          />
        </div>
      ) : null}
    </>
  );
}

function FeedPollContent({
  item,
  onVote,
}: {
  item: StudentDashboardFeedItem;
  onVote: (optionId: string) => void;
}) {
  const options = item.pollOptions ?? [];
  const totalVotes = options.reduce((sum, option) => sum + option.voteCount, 0);
  const showResults = Boolean(item.viewerPollVoteOptionId);

  return (
    <div className="mt-2">
      <h2 className="text-[14px] font-black leading-snug tracking-tight text-slate-900 dark:text-slate-100">
        {item.title}
      </h2>
      <div className="mt-3 space-y-2">
        {options.map((option) => {
          const percent = totalVotes > 0 ? Math.round((option.voteCount / totalVotes) * 100) : 0;
          const mine = item.viewerPollVoteOptionId === option.id;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onVote(option.id)}
              className={`relative w-full overflow-hidden rounded-[12px] border px-3 py-2.5 text-left transition ${
                mine
                  ? "border-[var(--student-accent)] bg-[var(--student-accent-soft)]"
                  : "border-slate-200 bg-white hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
              }`}
            >
              {showResults ? (
                <span
                  className="absolute inset-y-0 left-0 bg-slate-100 dark:bg-white/[0.06]"
                  style={{ width: `${percent}%` }}
                />
              ) : null}
              <span className="relative flex items-center justify-between gap-3">
                <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200">
                  {option.text}
                </span>
                {showResults ? (
                  <span className="text-[12px] font-black text-slate-500 dark:text-slate-400">
                    {percent}%
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11.5px] font-semibold text-slate-400 dark:text-slate-600">
        {totalVotes} {totalVotes === 1 ? "vote" : "votes"} {showResults ? "- You voted" : "- Tap to vote"}
      </p>
    </div>
  );
}

function FeedQuizContent({
  item,
  onAnswer,
}: {
  item: StudentDashboardFeedItem;
  onAnswer: (optionId: string) => void;
}) {
  const options = item.quizOptions ?? [];
  const answer = item.viewerQuizAnswer;

  return (
    <div className="mt-2">
      <h2 className="text-[14px] font-black leading-snug tracking-tight text-slate-900 dark:text-slate-100">
        {item.title}
      </h2>
      <div className="mt-3 space-y-2">
        {options.map((option) => {
          const mine = answer?.optionId === option.id;
          const correct = answer?.correctOptionId === option.id;
          const answered = Boolean(answer);
          const stateClass = !answered
            ? "border-slate-200 bg-white hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
            : correct
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200"
              : mine
                ? "border-red-300 bg-red-50 text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200"
                : "border-slate-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.03]";

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onAnswer(option.id)}
              disabled={answered}
              className={`flex w-full items-center justify-between gap-3 rounded-[12px] border px-3 py-2.5 text-left transition ${stateClass}`}
            >
              <span className="text-[12.5px] font-bold">{option.text}</span>
              {correct ? <Check className="h-4 w-4 shrink-0" strokeWidth={2.6} /> : null}
              {mine && !correct ? <X className="h-4 w-4 shrink-0" strokeWidth={2.6} /> : null}
            </button>
          );
        })}
      </div>
      <p className={`mt-2 text-[11.5px] font-bold ${answer ? answer.isCorrect ? "text-emerald-600 dark:text-emerald-300" : "text-red-500 dark:text-red-300" : "text-slate-400 dark:text-slate-600"}`}>
        {answer ? answer.isCorrect ? "Correct." : "Not quite. The right answer is highlighted." : "Tap an option to answer"}
      </p>
    </div>
  );
}

// ── Viewer avatar ─────────────────────────────────────────────────────────────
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

// ── Desktop composer ──────────────────────────────────────────────────────────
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
    <div className="hidden border-b border-slate-200/80 bg-white px-5 py-4 dark:border-white/[0.06] dark:bg-[#111] md:block">
      <div className="flex gap-3.5">
        <ViewerAvatar viewer={viewer} className="h-10 w-10 rounded-full" />
        <div className="min-w-0 flex-1 overflow-hidden rounded-[16px] border border-slate-200/80 bg-[#f5f5f5] px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
          <button
            type="button"
            onClick={onUploadOpen}
            className="block w-full truncate text-left text-[14px] font-medium text-slate-400 transition hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-400"
          >
            Share a note, handout, or past question
          </button>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-0.5">
              {composerTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.label}
                    type="button"
                    aria-label={tool.label}
                    title={tool.label}
                    className="flex h-8 w-8 items-center justify-center rounded-[9px] text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
                  >
                    <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onUploadOpen}
              className="rounded-[10px] bg-slate-950 px-4 py-1.5 text-[12.5px] font-bold text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Desktop feed tabs ─────────────────────────────────────────────────────────
function CreateActionChooser({
  onClose,
  onCreatePost,
  onUploadResource,
}: {
  onClose: () => void;
  onCreatePost: () => void;
  onUploadResource: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[140] flex h-dvh flex-col justify-end bg-black/25 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-4 backdrop-blur-sm md:items-center md:justify-center md:p-6">
      <div className="max-h-[calc(100dvh-1.5rem)] w-full animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)] overflow-y-auto rounded-[22px] border border-slate-200/80 bg-white p-4 shadow-[0_-16px_40px_rgba(15,23,42,0.16)] dark:border-white/[0.08] dark:bg-[#111] md:max-w-[420px] md:shadow-[0_16px_48px_rgba(0,0,0,0.28)]">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[13px] font-black text-slate-900 dark:text-white">
            Add to Studora
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
          >
            <X className="h-4 w-4" strokeWidth={2.3} />
          </button>
        </div>
        <div className="grid gap-2">
          <button
            type="button"
            onClick={onCreatePost}
            className="flex items-center gap-3 rounded-[16px] border border-slate-200/80 bg-slate-50 px-3.5 py-3 text-left transition hover:border-slate-300 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:border-white/[0.14] dark:hover:bg-white/[0.07]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-slate-950 text-white dark:bg-white dark:text-slate-950">
              <SquarePen className="h-5 w-5" strokeWidth={2.4} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-black text-slate-900 dark:text-white">
                Create post
              </span>
              <span className="mt-0.5 block text-[12px] font-semibold text-slate-500 dark:text-slate-500">
                Discussion, poll, or quiz
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={onUploadResource}
            className="flex items-center gap-3 rounded-[16px] border border-slate-200/80 bg-slate-50 px-3.5 py-3 text-left transition hover:border-slate-300 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:border-white/[0.14] dark:hover:bg-white/[0.07]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent)] text-white">
              <ArrowUpFromLine className="h-5 w-5" strokeWidth={2.4} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-black text-slate-900 dark:text-white">
                Upload resource
              </span>
              <span className="mt-0.5 block text-[12px] font-semibold text-slate-500 dark:text-slate-500">
                Notes, handouts, past questions
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

function CreatePostComposer({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (item: StudentDashboardFeedItem) => void;
}) {
  const { showToast } = useToast();
  const [kind, setKind] = useState<CreatePostKind>("TEXT");
  const [text, setText] = useState("");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const tabs: { icon: LucideIcon; id: CreatePostKind; label: string }[] = [
    { icon: MessageCircle, id: "TEXT", label: "Discussion" },
    { icon: BarChart3, id: "POLL", label: "Poll" },
    { icon: ListChecks, id: "QUIZ", label: "Quiz" },
  ];
  const cleanOptions = options.map((option) => option.trim()).filter(Boolean);
  const canSubmit =
    kind === "TEXT"
      ? text.trim().length > 0
      : question.trim().length > 0 && cleanOptions.length >= 2;

  function updateOption(index: number, value: string) {
    setOptions((current) =>
      current.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    );
  }

  function addOption() {
    setOptions((current) => (current.length >= 5 ? current : [...current, ""]));
  }

  function removeOption(index: number) {
    setOptions((current) => {
      const next = current.filter((_, optionIndex) => optionIndex !== index);
      return next.length >= 2 ? next : current;
    });
    setCorrectIndex((current) => Math.max(0, Math.min(current, options.length - 2)));
  }

  async function submitPost() {
    if (!canSubmit || submitting) {
      setError(
        kind === "TEXT"
          ? "Write something before posting."
          : "Add a question and at least two options.",
      );
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const body =
        kind === "TEXT"
          ? { kind, text: text.trim() }
          : kind === "POLL"
            ? { kind, options: cleanOptions, question: question.trim() }
            : {
                correctIndex: Math.max(
                  0,
                  cleanOptions.findIndex(
                    (option) => option === options[correctIndex]?.trim(),
                  ),
                ),
                kind,
                options: cleanOptions,
                question: question.trim(),
              };
      const response = await clientRateLimitedFetch(
        "/api/student/feed/posts",
        {
          body: JSON.stringify(body),
          headers: { "Content-Type": "application/json" },
          method: "POST",
        },
        {
          key: "student-create-post",
          limit: 8,
          minIntervalMs: 750,
          windowMs: 60_000,
        },
      );
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        item?: StudentDashboardFeedItem;
      };

      if (!response.ok || !payload.item) {
        throw new Error(payload.error ?? "Could not create this post.");
      }

      onCreated(payload.item);
      showToast({
        description: "Your post is now live in the feed.",
        title: "Post created",
        variant: "success",
      });
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not create this post.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[141] flex h-dvh flex-col bg-[#f5f5f5] dark:bg-[#0d0d0d] md:items-center md:justify-center md:bg-black/30 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 w-full flex-1 flex-col bg-[#f5f5f5] pb-[env(safe-area-inset-bottom,0px)] dark:bg-[#0d0d0d] md:max-h-[min(720px,calc(100dvh-3rem))] md:max-w-[560px] md:flex-none md:overflow-hidden md:rounded-[22px] md:border md:border-slate-200/80 md:bg-white md:pb-0 md:shadow-[0_16px_48px_rgba(15,23,42,0.16)] dark:md:border-white/[0.08] dark:md:bg-[#111]">
        <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-slate-200/80 px-4 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create post"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
          >
            <X className="h-4 w-4" strokeWidth={2.3} />
          </button>
          <p className="text-[13px] font-black text-slate-900 dark:text-white">
            Create post
          </p>
          <button
            type="button"
            onClick={submitPost}
            disabled={!canSubmit || submitting}
            className="inline-flex h-8 items-center justify-center rounded-[10px] bg-slate-950 px-3 text-[12px] font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
          >
            {submitting ? "Posting" : "Post"}
          </button>
        </header>

        <div className="grid grid-cols-3 gap-1 border-b border-slate-200/80 p-2 dark:border-white/[0.06]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = kind === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setKind(tab.id);
                  setError("");
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-[10px] text-[12px] font-black transition ${
                  active
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {kind === "TEXT" ? (
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Start a discussion..."
              maxLength={1000}
              className="min-h-[220px] w-full resize-none rounded-[16px] border border-slate-200/80 bg-white px-3.5 py-3 text-[14px] font-semibold leading-6 text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:ring-white/10"
            />
          ) : (
            <div className="space-y-3">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={kind === "POLL" ? "Ask a poll question..." : "Ask a quiz question..."}
                maxLength={150}
                className="min-h-[96px] w-full resize-none rounded-[16px] border border-slate-200/80 bg-white px-3.5 py-3 text-[14px] font-semibold leading-6 text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:ring-white/10"
              />
              <div className="space-y-2">
                {options.map((option, index) => (
                  <div key={index} className="flex items-center gap-2">
                    {kind === "QUIZ" ? (
                      <button
                        type="button"
                        onClick={() => setCorrectIndex(index)}
                        aria-label={`Mark option ${index + 1} correct`}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border text-[12px] font-black transition ${
                          correctIndex === index
                            ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/10 dark:text-emerald-200"
                            : "border-slate-200 bg-white text-slate-400 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-600 dark:hover:bg-white/[0.07]"
                        }`}
                      >
                        <Check className="h-4 w-4" strokeWidth={2.5} />
                      </button>
                    ) : null}
                    <input
                      value={option}
                      onChange={(event) => updateOption(index, event.target.value)}
                      placeholder={`Option ${index + 1}`}
                      maxLength={60}
                      className="h-10 min-w-0 flex-1 rounded-[12px] border border-slate-200/80 bg-white px-3 text-[13px] font-semibold text-slate-900 outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-600 dark:focus:border-white/20 dark:focus:ring-white/10"
                    />
                    {options.length > 2 ? (
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        aria-label={`Remove option ${index + 1}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-slate-400 transition hover:bg-red-50 hover:text-red-500 dark:text-slate-600 dark:hover:bg-red-400/10 dark:hover:text-red-300"
                      >
                        <X className="h-4 w-4" strokeWidth={2.4} />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addOption}
                disabled={options.length >= 5}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-slate-200/80 bg-white px-3 text-[12px] font-black text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.07]"
              >
                <ListChecks className="h-3.5 w-3.5" strokeWidth={2.4} />
                Add option
              </button>
            </div>
          )}

          {error ? (
            <p className="mt-3 rounded-[12px] border border-red-200/80 bg-red-50 px-3 py-2 text-[12px] font-bold text-red-600 dark:border-red-400/20 dark:bg-red-400/10 dark:text-red-200">
              {error}
            </p>
          ) : null}
        </main>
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
      className="sticky top-0 z-30 hidden h-[52px] grid-cols-2 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#111]/80 md:grid"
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
            className={`relative flex items-center justify-center gap-2 text-[13px] font-bold transition-colors duration-150 ${
              active
                ? "text-slate-950 dark:text-white"
                : "text-slate-400 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-300"
            }`}
          >
            <Icon className="h-[15px] w-[15px]" strokeWidth={active ? 2.8 : 2.2} />
            {tab.label}
            {active ? (
              <span className="absolute inset-x-8 bottom-0 h-[2px] rounded-t-full bg-slate-950 dark:bg-white" />
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}

// ── Desktop right rail ────────────────────────────────────────────────────────
function RailSection({
  icon: Icon,
  title,
  children,
  footer,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111] dark:shadow-none">
      <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
        <Icon className="h-[14px] w-[14px] text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
        <h2 className="text-[12px] font-black uppercase tracking-[0.08em] text-slate-500 dark:text-slate-500">
          {title}
        </h2>
      </div>
      <div className="px-4 py-3">{children}</div>
      {footer ? (
        <div className="border-t border-slate-200/80 px-4 py-2.5 dark:border-white/[0.06]">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

function DesktopRightRail({
  rightRail,
}: {
  rightRail: StudentDashboardRightRailData;
}) {
  return (
    <aside className="hidden h-full w-[300px] shrink-0 overflow-y-auto border-l border-slate-200/80 px-4 py-4 dark:border-white/[0.06] lg:block xl:w-[336px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="space-y-3">

        {/* Campus Trends */}
        <RailSection
          icon={TrendingUp}
          title="Trending on campus"
          footer={
            rightRail.campusTrends.length > 0 ? (
              <Link
                href="/student/search"
                className="text-[11px] font-bold text-slate-400 transition hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-300"
              >
                Show more
              </Link>
            ) : undefined
          }
        >
          {rightRail.campusTrends.length > 0 ? (
            <div className="space-y-0.5">
              {rightRail.campusTrends.map((trend) => (
                <Link
                  key={`${trend.href}-${trend.title}`}
                  href={trend.href}
                  className="flex items-center gap-2 rounded-[10px] px-2 py-2 transition hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-bold text-slate-800 dark:text-slate-200">
                      {trend.title}
                    </p>
                    <p className="truncate text-[10.5px] text-slate-400 dark:text-slate-600">
                      {trend.context}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10.5px] font-semibold tabular-nums text-slate-400 dark:text-slate-600">
                    {trend.posts}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-[10px] bg-slate-50 px-3 py-3 text-[12px] leading-5 text-slate-400 dark:bg-white/[0.03] dark:text-slate-600">
              No campus trends yet.
            </p>
          )}
        </RailSection>

        {/* Top Contributors */}
        <RailSection
          icon={UsersRound}
          title="Top contributors"
          footer={
            rightRail.topContributors.length > 0 ? (
              <Link
                href="/student/search"
                className="text-[11px] font-bold text-slate-400 transition hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-300"
              >
                Show more
              </Link>
            ) : undefined
          }
        >
          {rightRail.topContributors.length > 0 ? (
            <div className="space-y-1">
              {rightRail.topContributors.map((contributor) => (
                <Link
                  key={contributor.handle}
                  href={contributor.href}
                  className="group flex items-center gap-2.5 rounded-[10px] px-2 py-2 transition hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                >
                  {contributor.imageUrl ? (
                    <Image
                      src={contributor.imageUrl}
                      alt={`${contributor.name} profile image`}
                      width={30}
                      height={30}
                      className="h-[30px] w-[30px] shrink-0 rounded-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <span
                      className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full text-[10px] font-black ${toneConfig[contributor.tone].avatar}`}
                    >
                      {contributor.initials}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1">
                      <p className="truncate text-[12px] font-bold text-slate-800 dark:text-slate-200">
                        {contributor.name}
                      </p>
                      {contributor.topContributor ? (
                        <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-px text-[9px] font-bold text-slate-500 dark:bg-white/[0.06] dark:text-slate-500">
                          Top
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[10.5px] text-slate-400 dark:text-slate-600">
                      {contributor.meta || contributor.handle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-slate-200 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-500 transition group-hover:border-slate-950 group-hover:bg-slate-950 group-hover:text-white dark:border-white/[0.08] dark:text-slate-500 dark:group-hover:border-white dark:group-hover:bg-white dark:group-hover:text-slate-950">
                    View
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-[10px] bg-slate-50 px-3 py-3 text-[12px] leading-5 text-slate-400 dark:bg-white/[0.03] dark:text-slate-600">
              No contributor data yet.
            </p>
          )}
        </RailSection>

        {/* Trending Courses */}
        <RailSection
          icon={BookOpenText}
          title="Trending courses"
          footer={
            rightRail.trendingCourses.length > 0 ? (
              <Link
                href="/student/courses"
                className="text-[11px] font-bold text-slate-400 transition hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-300"
              >
                View all courses
              </Link>
            ) : undefined
          }
        >
          {rightRail.trendingCourses.length > 0 ? (
            <div className="space-y-0.5">
              {rightRail.trendingCourses.map((course) => (
                <Link
                  key={course.code}
                  href={course.href}
                  className="flex items-center gap-2.5 rounded-[10px] px-2 py-2 transition hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                >
                  <span className="w-[54px] shrink-0 rounded-[7px] border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-center text-[10px] font-black text-slate-600 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-400">
                    {course.code}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-slate-500 dark:text-slate-500">
                    {course.title}
                  </span>
                  <span className="shrink-0 text-[10.5px] font-semibold text-slate-400 dark:text-slate-600">
                    {course.resources}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-[10px] bg-slate-50 px-3 py-3 text-[12px] leading-5 text-slate-400 dark:bg-white/[0.03] dark:text-slate-600">
              No course trend data yet.
            </p>
          )}
        </RailSection>

      </div>
    </aside>
  );
}

function DesktopRightRailSkeleton() {
  return (
    <aside className="hidden h-full w-[300px] shrink-0 overflow-y-auto border-l border-slate-200/80 px-4 py-4 dark:border-white/[0.06] lg:block xl:w-[336px]">
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, section) => (
          <section
            key={section}
            className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white dark:border-white/[0.06] dark:bg-[#111]"
          >
            <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
              <div className="h-[14px] w-[14px] rounded-full bg-slate-100 dark:bg-white/[0.06]" />
              <div className="h-3 w-24 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            </div>
            <div className="space-y-2.5 px-4 py-3">
              {Array.from({ length: section === 2 ? 4 : 3 }, (_, item) => (
                <div key={item} className="flex animate-pulse items-center gap-2.5 px-2">
                  <div className="h-[30px] w-[30px] rounded-full bg-slate-100 dark:bg-white/[0.06]" />
                  <div className="min-w-0 flex-1">
                    <div className="h-3 w-4/5 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
                    <div className="mt-1.5 h-2.5 w-3/5 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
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

// ── Feed card ─────────────────────────────────────────────────────────────────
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
  const [feedItem, setFeedItem] = useState(item);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const getPostSnapshot = () => buildStudentPostSnapshot({ item: feedItem, viewer });
  const showMetadataChips = feedItem.kind === "RESOURCE" || feedItem.kind === "QUIZ";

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

  const handlePollVote = async (optionId: string) => {
    if (feedItem.kind !== "POLL") return;
    const previous = feedItem;
    setFeedItem((current) => ({
      ...current,
      pollOptions: (current.pollOptions ?? []).map((option) => {
        if (option.id === optionId) {
          return {
            ...option,
            voteCount: option.voteCount + (current.viewerPollVoteOptionId === optionId ? 0 : 1),
          };
        }
        if (option.id === current.viewerPollVoteOptionId) {
          return { ...option, voteCount: Math.max(0, option.voteCount - 1) };
        }
        return option;
      }),
      viewerPollVoteOptionId: optionId,
    }));
    try {
      const response = await clientRateLimitedFetch(
        "/api/student/feed/actions/poll-vote",
        {
          body: JSON.stringify({ optionId, resourceId: feedItem.id }),
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          method: "POST",
        },
        { dedupe: false, key: `student-feed-poll:${feedItem.id}`, limit: 30, minIntervalMs: 150, windowMs: 60_000 },
      );
      const payload = (await response.json().catch(() => null)) as {
        options?: StudentDashboardFeedItem["pollOptions"];
        viewerPollVoteOptionId?: string;
      } | null;
      if (!response.ok || !payload?.options) throw new Error("Poll vote failed.");
      setFeedItem((current) => ({
        ...current,
        pollOptions: payload.options,
        viewerPollVoteOptionId: payload.viewerPollVoteOptionId ?? optionId,
      }));
    } catch {
      setFeedItem(previous);
    }
  };

  const handleQuizAnswer = async (optionId: string) => {
    if (feedItem.kind !== "QUIZ" || feedItem.viewerQuizAnswer) return;
    try {
      const response = await clientRateLimitedFetch(
        "/api/student/feed/actions/quiz-answer",
        {
          body: JSON.stringify({ optionId, resourceId: feedItem.id }),
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          method: "POST",
        },
        { dedupe: false, key: `student-feed-quiz:${feedItem.id}`, limit: 30, minIntervalMs: 150, windowMs: 60_000 },
      );
      const payload = (await response.json().catch(() => null)) as StudentDashboardFeedItem["viewerQuizAnswer"] | null;
      if (!response.ok || !payload) throw new Error("Quiz answer failed.");
      setFeedItem((current) => ({ ...current, viewerQuizAnswer: payload }));
    } catch {
      // Leave the unanswered state in place; a toast would be noise for this compact feed action.
    }
  };

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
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
        className={`group relative border-b border-slate-200/80 px-4 pb-2 pt-4 transition-colors duration-200 dark:border-white/[0.06] sm:px-5 ${
          active ? "bg-slate-50/80 dark:bg-white/[0.025]" : "bg-white hover:bg-slate-50/80 dark:bg-transparent dark:hover:bg-white/[0.025]"
        }`}
      >
        <div className="flex gap-3">
          {/* Avatar */}
          <div className="pt-0.5">
            <DeptAvatar item={item} viewer={viewer} />
          </div>

          <div className="min-w-0 flex-1 pb-0.5">
            {/* Header row */}
            <div className="flex min-w-0 items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <Link
                    href={item.authorProfileHref}
                    className="truncate text-[13px] font-black text-slate-900 transition hover:text-[var(--student-accent)] dark:text-slate-100"
                  >
                    {item.author}
                  </Link>
                  {item.authorVerified ? (
                    <span
                      className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                      title="Verified student"
                    >
                      <Check className="h-2 w-2" strokeWidth={3} />
                    </span>
                  ) : null}
                  <span className="text-[12px] text-slate-400 dark:text-slate-600">
                    {item.authorHandle}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-[12px] text-slate-400 dark:text-slate-600">
                    {item.time}
                  </span>
                </div>

              </div>

              {/* Menu */}
              <div className="relative shrink-0" ref={menuRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="More options"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 opacity-100 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400 md:opacity-0 md:group-hover:opacity-100"
                >
                  <MoreHorizontal className="h-[15px] w-[15px]" strokeWidth={2} />
                </button>
                {menuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-8 z-40 w-44 overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-white/[0.06] dark:bg-[#1a1a1a] dark:shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
                  >
                    <Link
                      href={item.previewHref}
                      role="menuitem"
                      className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Preview resource
                    </Link>
                    <Link
                      href={`/student/sage?resourceId=${encodeURIComponent(item.id)}`}
                      role="menuitem"
                      className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12px] font-semibold text-violet-600 transition hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-500/10"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Drone className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Ask Sage
                    </Link>
                    <div className="my-0.5 h-px bg-slate-100 dark:bg-white/[0.06]" />
                    <button
                      type="button"
                      role="menuitem"
                      className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12px] font-semibold text-red-400 transition hover:bg-red-50 dark:hover:bg-red-500/10"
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

            {/* Title */}
            {feedItem.kind === "RESOURCE" ? (
              <>
                <Link
                  href={feedItem.href}
                  className="mt-2 block"
                  onClick={(event) => handlePostOpen(event)}
                  onMouseEnter={handlePostNavigation}
                  onTouchStart={handlePostNavigation}
                >
                  <h2 className="text-[14px] font-black leading-snug tracking-tight text-slate-900 transition hover:text-slate-700 dark:text-slate-100 dark:hover:text-slate-300">
                    {feedItem.title}
                  </h2>
                </Link>

                <ExpandableDescription
                  text={feedItem.description}
                  className="mt-1 text-[12.5px] leading-[1.65] text-slate-500 dark:text-slate-500"
                />

                <Link
                  href={feedItem.href}
                  className="mt-2.5 block"
                  onClick={(event) => handlePostOpen(event)}
                  onMouseEnter={handlePostNavigation}
                  onTouchStart={handlePostNavigation}
                >
                  <PdfPreview item={feedItem} />
                </Link>
              </>
            ) : feedItem.kind === "POLL" ? (
              <FeedPollContent item={feedItem} onVote={handlePollVote} />
            ) : feedItem.kind === "QUIZ" ? (
              <FeedQuizContent item={feedItem} onAnswer={handleQuizAnswer} />
            ) : (
              <FeedTextPostContent item={feedItem} />
            )}

            {showMetadataChips ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {showUniversity && item.universityName ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
                    <School className="h-3 w-3" strokeWidth={2.2} />
                    {item.universityName}
                  </span>
                ) : null}
                {[item.category, item.meta, item.badge].filter(Boolean).map((tag, index) => (
                  <BadgePill
                    key={`${tag}-${index}`}
                    label={tag}
                    tone={item.departmentTone}
                  />
                ))}
              </div>
            ) : null}

            {/* Actions */}
            <div className="mt-1 flex items-center gap-1">
              <FeedAction
                icon={MessageCircle}
                label={item.comments}
                href={item.href}
                onClick={(event) =>
                  handlePostOpen(event as ReactMouseEvent<HTMLAnchorElement>, {
                    commentsActive: true,
                  })
                }
                onMouseEnter={handlePostNavigation}
                onTouchStart={handlePostNavigation}
              />
              <FeedAction icon={Repeat2} label={item.reposts} />
              <LocalLikeButton
                initialLabel={feedItem.likes}
                initialLiked={Boolean(feedItem.viewerLiked)}
                live={false}
                resourceId={feedItem.id}
                viewerUserId={viewer.userId}
                className="group inline-flex min-w-0 items-center gap-1 rounded-full px-2 py-1.5 text-[12px] font-semibold text-slate-400 transition-all duration-150 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
                iconClassName="h-[15px] w-[15px]"
              />
              <FeedAction icon={BarChart3} label={item.views} />
              <span className="flex-1" />
              <PostBookmarkButton
                initialBookmarked={Boolean(feedItem.viewerBookmarked)}
                resourceId={feedItem.id}
                className="group inline-flex min-w-0 items-center gap-1 rounded-full px-2 py-1.5 text-[12px] font-semibold text-slate-400 transition-all duration-150 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-70 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
              />
              {feedItem.kind === "RESOURCE" ? (
                <FeedAction icon={Drone} href={`/student/sage?resourceId=${encodeURIComponent(feedItem.id)}`} className="text-violet-500 hover:text-violet-600 dark:text-violet-400 dark:hover:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/10" />
              ) : feedItem.kind === "QUIZ" ? (
                <FeedAction icon={Drone} href={`/student/sage?prefill=${encodeURIComponent(buildQuizSagePrompt(feedItem))}`} className="text-violet-500 hover:text-violet-600 dark:text-violet-400 dark:hover:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/10" />
              ) : null}
              <FeedAction icon={ArrowUpFromLine} accent onClick={() => setShareOpen(true)} />
            </div>
          </div>
        </div>
      </article>

      {shareOpen ? (
        <FeedShareModal
          item={feedItem}
          onClose={() => setShareOpen(false)}
        />
      ) : null}

      <StudentResourceReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        resourceId={item.id}
        resourceTitle={item.title}
      />
    </>
  );
}

// ── Empty feed ────────────────────────────────────────────────────────────────
function FeedShareModal({
  item,
  onClose,
}: {
  item: StudentDashboardFeedItem;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<"copied" | "idle" | "shared">("idle");
  const shareUrl =
    typeof window === "undefined"
      ? item.href
      : new URL(item.href, window.location.origin).toString();
  const canUseNativeShare =
    typeof navigator !== "undefined" && "share" in navigator;

  const recordShare = () => {
    void clientRateLimitedFetch(
      "/api/student/feed/actions/share",
      {
        body: JSON.stringify({ resourceId: item.id }),
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      },
      {
        dedupe: false,
        key: `student-feed-share:${item.id}`,
        limit: 20,
        minIntervalMs: 300,
        windowMs: 60_000,
      },
    ).catch(() => {});
  };

  const handleNativeShare = async () => {
    try {
      if (!canUseNativeShare) return;
      await navigator.share({
        text: item.description,
        title: item.title,
        url: shareUrl,
      });
      setStatus("shared");
      recordShare();
    } catch {
      // User-cancelled native share dialogs are expected.
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("copied");
      recordShare();
    } catch {
      setStatus("idle");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/35 px-3 pb-3 pt-10 backdrop-blur-[2px] md:items-center md:p-6">
      <button
        type="button"
        aria-label="Close share modal"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-[18px] border border-slate-200/80 bg-white shadow-[0_18px_44px_rgba(15,23,42,0.18)] dark:border-white/[0.08] dark:bg-[#111]">
        <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
          <div className="min-w-0">
            <p className="text-[13px] font-black text-slate-900 dark:text-slate-100">
              Share post
            </p>
            <p className="mt-0.5 truncate text-[11.5px] font-semibold text-slate-400 dark:text-slate-600">
              {item.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>
        <div className="space-y-2 p-3">
          {canUseNativeShare ? (
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex w-full items-center gap-3 rounded-[12px] px-3 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/[0.06]"
            >
              <ArrowUpFromLine className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
              <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                Share with system dialog
              </span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full items-center gap-3 rounded-[12px] px-3 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/[0.06]"
          >
            <Copy className="h-4 w-4 text-slate-500 dark:text-slate-400" strokeWidth={2.4} />
            <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
              Copy post link
            </span>
          </button>
        </div>
        {status !== "idle" ? (
          <div className="border-t border-slate-200/80 px-4 py-2.5 text-[11.5px] font-bold text-emerald-600 dark:border-white/[0.06] dark:text-emerald-300">
            {status === "copied" ? "Link copied." : "Shared."}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function EmptyFeed({ tab }: { tab: FeedTab["id"] }) {
  const message =
    tab === "across-universities"
      ? "No resources from other universities match your department yet."
      : "No resources are available for your university feed yet.";

  return (
    <div className="px-4 py-14 text-center sm:px-6">
      <div className="mx-auto max-w-sm rounded-[16px] border border-slate-200/80 bg-white px-5 py-8 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <BookOpenText className="mx-auto h-5 w-5 text-slate-300 dark:text-slate-700" strokeWidth={2.2} />
        <p className="mt-3 text-[13.5px] font-black text-slate-800 dark:text-slate-200">
          Nothing to show
        </p>
        <p className="mt-1.5 text-[12px] leading-5 text-slate-400 dark:text-slate-600">
          {message}
        </p>
      </div>
    </div>
  );
}

// ── Feed caught up ────────────────────────────────────────────────────────────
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
      <div className="px-4 py-6 text-center">
        <p className="text-[12px] font-semibold text-slate-400 dark:text-slate-600">
          No more older posts to show.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 py-6">
      <div className="rounded-[16px] border border-slate-200/80 bg-white px-4 py-5 text-center shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111]">
        <BookOpenText className="mx-auto h-5 w-5 text-slate-300 dark:text-slate-700" strokeWidth={2.2} />
        <p className="mt-2 text-[13px] font-black text-slate-800 dark:text-slate-200">
          You&apos;re all caught up
        </p>
        <p className="mt-1 text-[12px] leading-5 text-slate-400 dark:text-slate-600">
          You&apos;ve seen the latest matching resources.
        </p>
        <button
          type="button"
          onClick={onViewOlder}
          disabled={loading}
          className="mt-3 inline-flex h-8 items-center justify-center rounded-[10px] bg-slate-950 px-4 text-[12px] font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
        >
          {loading ? "Loading older posts" : "View older posts"}
        </button>
      </div>
    </div>
  );
}

// ── Feed skeleton ─────────────────────────────────────────────────────────────
function FeedSkeleton() {
  return (
    <div className="border-b border-slate-200/80 bg-white px-4 py-4 dark:border-white/[0.06] dark:bg-transparent sm:px-5">
      <div className="flex gap-3">
        <div className="h-10 w-10 shrink-0 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
        <div className="min-w-0 flex-1 animate-pulse">
          <div className="flex items-center gap-2">
            <div className="h-3 w-24 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="h-3 w-14 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          </div>
          <div className="mt-3 h-4 w-4/5 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-2 h-3 w-full rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-1.5 h-3 w-2/3 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-3 h-[72px] rounded-[14px] bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-3 flex gap-2">
            <div className="h-5 w-12 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="h-5 w-12 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="h-5 w-12 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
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

// ── Feed error ────────────────────────────────────────────────────────────────
function FeedError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="px-4 py-10 text-center sm:px-6">
      <div className="mx-auto max-w-sm rounded-[16px] border border-red-200/80 bg-red-50 px-5 py-6 text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
        <p className="text-[13px] font-black">Could not load this feed.</p>
        <p className="mt-1.5 text-[12px] leading-5">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-8 items-center justify-center rounded-[10px] bg-red-600 px-4 text-[12px] font-bold text-white transition hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

// ── Upload options overlay ────────────────────────────────────────────────────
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
    <div className="fixed inset-0 z-[140] flex h-dvh flex-col bg-[#f5f5f5] dark:bg-[#0d0d0d] md:items-center md:justify-center md:bg-black/30 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 w-full flex-1 flex-col bg-[#f5f5f5] pb-[env(safe-area-inset-bottom,0px)] dark:bg-[#0d0d0d] md:max-h-[min(520px,calc(100dvh-3rem))] md:max-w-[520px] md:flex-none md:overflow-hidden md:rounded-[20px] md:border md:border-slate-200/80 md:bg-white md:pb-0 md:shadow-[0_16px_48px_rgba(15,23,42,0.16)] dark:md:border-white/[0.06] dark:md:bg-[#111]">
        <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-slate-200/80 px-4 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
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
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-[2.5px] border-slate-200 border-t-slate-950 dark:border-white/10 dark:border-t-white" />
                <p className="mt-4 text-[13px] font-black text-slate-900 dark:text-white">
                  Preparing upload
                </p>
                <p className="mt-1.5 text-[12px] font-medium leading-5 text-slate-400 dark:text-slate-600">
                  Loading your courses and upload options.
                </p>
              </>
            ) : (
              <>
                <p className="text-[13px] font-black text-slate-900 dark:text-white">
                  Could not prepare upload
                </p>
                <p className="mt-1.5 text-[12px] font-medium leading-5 text-slate-400 dark:text-slate-600">
                  {error ?? "Check your connection and try again."}
                </p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-4 inline-flex h-9 items-center justify-center rounded-[10px] bg-slate-950 px-5 text-[12.5px] font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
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

// ── Mobile feed header ────────────────────────────────────────────────────────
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
      className={`fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-[#f5f5f5]/90 backdrop-blur-xl transition-transform duration-300 ease-out will-change-transform dark:border-white/[0.06] dark:bg-[#0d0d0d]/90 md:hidden ${
        chromeHidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      {/* Top bar */}
      <div className="flex h-[52px] items-center justify-between gap-3 px-4">
        <button
          type="button"
          onClick={onAccountOpen}
          aria-label="Open account menu"
          aria-haspopup="dialog"
          aria-controls="student-account-drawer"
          className="relative shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f5f5f5] dark:focus-visible:ring-white/20"
        >
          <ViewerAvatar viewer={viewer} className="h-[34px] w-[34px] rounded-full" />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#f5f5f5] bg-emerald-400 dark:border-[#0d0d0d]" />
        </button>

        <Link href="/student/home" className="text-slate-950 dark:text-white">
          <StudoraLogo compact className="h-7 w-auto" />
        </Link>

        <StudentNotificationsTrigger
          className="relative flex h-[34px] w-[34px] items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
          iconClassName="h-[18px] w-[18px]"
          dotClassName="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-[#f5f5f5] bg-emerald-400 dark:border-[#0d0d0d]"
        />
      </div>

      {viewer.academic ? (
        <div className="flex min-h-9 items-center gap-1.5 overflow-x-auto border-t border-slate-200/70 px-3 pb-2 pt-1.5 dark:border-white/[0.05]">
          {[viewer.academic.university, viewer.academic.department, viewer.academic.level].map((item) => (
            <span
              key={item}
              className="shrink-0 rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-[10.5px] font-black text-slate-600 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-300"
            >
              {item}
            </span>
          ))}
        </div>
      ) : null}

      {/* Tab bar */}
      <nav
        className="grid h-9 grid-cols-2 items-stretch px-2"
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
              className={`relative flex items-center justify-center gap-1.5 text-[12px] font-bold transition-colors ${
                active
                  ? "text-slate-950 dark:text-white"
                  : "text-slate-400 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={active ? 2.8 : 2.2} />
              {tab.label}
              {active ? (
                <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-t-full bg-slate-950 dark:bg-white" />
              ) : null}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

// ── Feed refresh bar ──────────────────────────────────────────────────────────
function FeedRefreshBar({ count, onClick }: { count: number; onClick: () => void }) {
  if (count <= 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[6.5rem] z-50 flex justify-center px-3 md:top-[4.5rem]">
      <button
        type="button"
        onClick={onClick}
        className="pointer-events-auto inline-flex h-7 max-w-[calc(100vw-2rem)] items-center justify-center gap-1.5 rounded-full bg-slate-950 px-2.5 text-[10.5px] font-bold text-white shadow-[0_8px_20px_rgba(15,23,42,0.20)] transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 sm:h-8 sm:px-3 sm:text-[11px]"
      >
        <ArrowUpFromLine className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={2.5} />
        Show {count === 1 ? "1 new post" : `${count} new posts`}
      </button>
    </div>
  );
}

// ── Feed list ─────────────────────────────────────────────────────────────────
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
        <FeedError message={activeFeedPage.error} onRetry={() => onRetry("replace")} />
      ) : activeFeedItems.length > 0 ? (
        activeFeedItems.map((item) => (
          <FeedCard
            key={`${activeFeedTab}-${item.href}-${item.viewerPollVoteOptionId ?? ""}-${item.viewerQuizAnswer?.optionId ?? ""}`}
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
        <div className="px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={() => onRetry("append")}
            className="flex w-full items-center justify-center rounded-[14px] border border-red-200/80 bg-red-50 px-4 py-3 text-[12px] font-bold text-red-600 transition hover:bg-red-100/80 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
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

// ── Feed column ───────────────────────────────────────────────────────────────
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
      className="relative min-w-0 flex-1 md:h-full md:overflow-y-auto md:border-x md:border-slate-200/80 dark:md:border-white/[0.06] md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden"
    >
      <FeedRefreshBar count={newPostCount} onClick={onRefresh} />
      <DesktopFeedTabs activeFeedTab={activeFeedTab} onFeedTabChange={onFeedTabChange} />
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

// ── Upload / post overlay helpers ─────────────────────────────────────────────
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
      <StudentDashboardUploadClient courses={uploadOptions.courses} onClose={onClose} />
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
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#f5f5f5] dark:bg-[#0d0d0d] md:absolute md:inset-0 md:overflow-hidden md:bg-[#f5f5f5] dark:md:bg-[#0d0d0d]">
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

// ── Hooks (unchanged logic, same as original) ─────────────────────────────────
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

    if (uploadOptions.status === "ready" || uploadOptions.status === "loading") return;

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
        setUploadOptions({ courses: payload.courses ?? [], error: null, status: "ready" });
      })
      .catch((error) => {
        setUploadOptions({
          courses: null,
          error: error instanceof Error ? error.message : "Could not load upload options.",
          status: "error",
        });
      });
  }, [activeFeedTab, getFeedScrollTop, lastScrollTopRef, scrollByTabRef, uploadOptions.status]);

  const closeUpload = useCallback(() => {
    const storedScrollTop =
      scrollByTabRef.current[activeFeedTab] ?? lastScrollTopRef.current;
    setUploadOpen(false);
    window.requestAnimationFrame(() => {
      setFeedScrollTop(storedScrollTop);
    });
  }, [activeFeedTab, lastScrollTopRef, scrollByTabRef, setFeedScrollTop]);

  return { closeUpload, openUpload, uploadOpen, uploadOptions };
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
    return scrollTarget instanceof Window ? scrollTarget.scrollY : scrollTarget.scrollTop;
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
  }, [activeFeedItems.length, activeFeedTab, feedRef, setFeedScrollTop, storedFeedSessionRef]);

  useEffect(() => {
    const feedElement = feedRef.current;
    if (!feedElement) return;
    const isMd = () => window.innerWidth >= 768;
    const getMobileScrollTarget = () => feedElement.closest("main") ?? window;
    const getActiveScrollTarget = () => isMd() ? feedElement : getMobileScrollTarget();
    const getScrollTop = () => {
      const scrollTarget = getActiveScrollTarget();
      return scrollTarget instanceof Window ? scrollTarget.scrollY : scrollTarget.scrollTop;
    };
    const getScrollProgress = () => {
      const scrollTarget = getActiveScrollTarget();
      const scrollTop = scrollTarget instanceof Window ? scrollTarget.scrollY : scrollTarget.scrollTop;
      const scrollHeight = scrollTarget instanceof Window ? document.documentElement.scrollHeight : scrollTarget.scrollHeight;
      const clientHeight = scrollTarget instanceof Window ? window.innerHeight : scrollTarget.clientHeight;
      const availableScroll = scrollHeight - clientHeight;
      return availableScroll > 0 ? scrollTop / availableScroll : 0;
    };
    const syncMobileNav = (hidden: boolean) => {
      if (chromeHiddenRef.current === hidden) return;
      chromeHiddenRef.current = hidden;
      setChromeHidden(hidden);
      window.dispatchEvent(new CustomEvent("student-mobile-nav-visibility", { detail: { hidden } }));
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
        accumulatedDeltaRef.current = directionChanged ? delta : accumulatedDeltaRef.current + delta;
        if (accumulatedDeltaRef.current > 28) { syncMobileNav(true); accumulatedDeltaRef.current = 0; }
        else if (accumulatedDeltaRef.current < -28) { syncMobileNav(false); accumulatedDeltaRef.current = 0; }
      }
      lastScrollTopRef.current = Math.max(currentScrollTop, 0);
      scrollByTabRef.current[activeFeedTab] = lastScrollTopRef.current;
      if (getScrollProgress() > 0.5 && activeFeedPage.nextCursor && activeFeedPage.status !== "loading") {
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
    activeFeedPage.nextCursor, activeFeedPage.status, activeFeedTab,
    feedRef, lastScrollTopRef, loadFeedPage, persistFeedSession, scrollByTabRef,
  ]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const feedElement = feedRef.current;
    if (!sentinel || !activeFeedPage.nextCursor || activeFeedPage.status === "loading") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadFeedPage(activeFeedTab, "append");
        }
      },
      { root: window.innerWidth >= 768 ? feedElement : null, rootMargin: "480px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [activeFeedPage.nextCursor, activeFeedPage.status, activeFeedTab, feedRef, loadFeedPage, loadMoreRef]);

  useEffect(() => {
    const feedElement = feedRef.current;
    const cards = Array.from(feedElement?.querySelectorAll<HTMLElement>("[data-feed-item-id]") ?? []);
    if (cards.length === 0) { setActiveFeedItemId(null); return; }
    const ratios = new Map<string, number>();
    const setMostVisibleCard = () => {
      let nextId = cards[0]?.dataset.feedItemId ?? null;
      let bestRatio = -1;
      for (const card of cards) {
        const id = card.dataset.feedItemId;
        if (!id) continue;
        const ratio = ratios.get(id) ?? 0;
        if (ratio > bestRatio) { bestRatio = ratio; nextId = id; }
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
      { root: window.innerWidth >= 768 ? feedElement : null, threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const card of cards) {
      const id = card.dataset.feedItemId;
      if (id) ratios.set(id, 0);
      observer.observe(card);
    }
    setMostVisibleCard();
    return () => observer.disconnect();
  }, [activeFeedItems, activeFeedTab, feedRef, setActiveFeedItemId]);

  return { chromeHidden, getFeedScrollTop, setFeedScrollTop };
}

// ── Main client component ─────────────────────────────────────────────────────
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
  const [activeFeedTab, setActiveFeedTab] = useState<FeedTabId>("my-university");
  const [feedPages, setFeedPages] = useState<Record<FeedTabId, FeedPageState>>(
    () => getEmptyFeedPages(initialFeed),
  );
  const [rightRail, setRightRail] = useState<StudentDashboardRightRailData | null>(null);
  const [activeFeedItemId, setActiveFeedItemId] = useState<string | null>(
    initialFeed?.items[0]?.id ?? null,
  );
  const [createActionsOpen, setCreateActionsOpen] = useState(false);
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<SelectedPostState | null>(null);
  const [pendingRefresh, setPendingRefresh] = useState<FeedApiResponse | null>(null);

  const activeFeedPage = feedPages[activeFeedTab];
  const acrossUniversitiesFeedPage = feedPages["across-universities"];
  const activeFeedItems = activeFeedPage.items;
  const pendingRefreshCount = pendingRefresh
    ? Math.max(1, (() => {
        const currentFirstId = activeFeedItems[0]?.id;
        if (!currentFirstId) return pendingRefresh.items.length;
        const currentFirstIndex = pendingRefresh.items.findIndex((item) => item.id === currentFirstId);
        return currentFirstIndex > 0 ? currentFirstIndex : pendingRefresh.items.length;
      })())
    : 0;
  const showUniversity = activeFeedTab === "across-universities";

  const feedRef = useRef<HTMLDivElement>(null);
  const activeFeedTabRef = useRef(activeFeedTab);
  const feedPagesRef = useRef(feedPages);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const inFlightFeedRequestsRef = useRef<Set<string>>(new Set());
  const lastScrollTopRef = useRef(0);
  const storageWriteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollByTabRef = useRef<Record<FeedTabId, number>>({
    "across-universities": storedFeedSessionRef.current?.scrollByTab?.["across-universities"] ?? 0,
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
        if (storageWriteTimeoutRef.current) { clearTimeout(storageWriteTimeoutRef.current); storageWriteTimeoutRef.current = null; }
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
      "across-universities": storedSession.scrollByTab?.["across-universities"] ?? 0,
      "my-university":
        storedSession.scrollByTab?.["my-university"] ??
        (storedSession.activeFeedTab === "my-university" ? storedSession.scrollTop : 0),
    };
    lastScrollTopRef.current = storedSession.scrollTop;
    setActiveFeedTab(storedSession.activeFeedTab);
    setFeedPages(storedSession.feedPages);
  }, [feedSessionKey]);

  useEffect(
    () => () => {
      if (storageWriteTimeoutRef.current) clearTimeout(storageWriteTimeoutRef.current);
    },
    [],
  );

  const loadFeedPage = useCallback(
    async (tab: FeedTabId, mode: "append" | "replace", options: { includeSeen?: boolean } = {}) => {
      const current = feedPagesRef.current[tab];
      const includeSeen = Boolean(options.includeSeen);
      const cursor = mode === "append"
        ? includeSeen ? current.nextCursor ?? current.items.at(-1)?.id ?? null : current.nextCursor
        : null;
      const requestKey = `${tab}:${mode}:${includeSeen ? "seen" : "fresh"}:${cursor ?? "first"}`;
      if (current.status === "loading") return;
      if (mode === "append" && !cursor && !includeSeen) return;
      if (inFlightFeedRequestsRef.current.has(requestKey)) return;
      inFlightFeedRequestsRef.current.add(requestKey);
      setFeedPages((pages) => ({ ...pages, [tab]: { ...pages[tab], error: null, status: "loading" } }));
      try {
        const params = new URLSearchParams({ limit: "12", tab });
        if (mode === "append" && cursor) params.set("cursor", cursor);
        if (includeSeen) params.set("includeSeen", "1");
        const response = await clientRateLimitedFetch(
          `/api/student/home-feed?${params.toString()}`,
          { cache: "no-store" },
          { dedupe: true, key: `student-home-feed:${requestKey}`, limit: 18, minIntervalMs: 200, windowMs: 10_000 },
        );
        if (!response.ok) throw new Error("The latest resources could not be fetched.");
        const payload = (await response.json()) as FeedApiResponse;
        setFeedPages((pages) => ({
          ...pages,
          [tab]: {
            error: null,
            hasFetched: true,
            showingOlder: includeSeen || (mode === "append" && pages[tab].showingOlder),
            items: mode === "append"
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
            error: error instanceof Error ? error.message : "The latest resources could not be fetched.",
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

  const { chromeHidden, getFeedScrollTop, setFeedScrollTop } = useStudentFeedScroll({
    activeFeedItems, activeFeedPage, activeFeedTab, feedRef,
    lastScrollTopRef, loadFeedPage, loadMoreRef, persistFeedSession,
    scrollByTabRef, setActiveFeedItemId, storedFeedSessionRef,
  });

  useStudentFeedImpressionTracking({ activeFeedItems, activeFeedTab, feedRef });

  const { closeUpload, openUpload, uploadOpen, uploadOptions } = useStudentUploadOptions({
    activeFeedTab, getFeedScrollTop, lastScrollTopRef, scrollByTabRef, setFeedScrollTop,
  });
  useStudentMobileNavVisibility(createActionsOpen || createPostOpen || uploadOpen);

  const openCreateActions = useCallback(() => {
    const currentScrollTop = getFeedScrollTop();
    scrollByTabRef.current[activeFeedTab] = currentScrollTop;
    lastScrollTopRef.current = currentScrollTop;
    setCreateActionsOpen(true);
  }, [activeFeedTab, getFeedScrollTop]);

  const closeCreateActions = useCallback(() => {
    const storedScrollTop = scrollByTabRef.current[activeFeedTab] ?? lastScrollTopRef.current;
    setCreateActionsOpen(false);
    window.requestAnimationFrame(() => { setFeedScrollTop(storedScrollTop); });
  }, [activeFeedTab, setFeedScrollTop]);

  const openCreatePost = useCallback(() => {
    setCreateActionsOpen(false);
    setCreatePostOpen(true);
  }, []);

  const closeCreatePost = useCallback(() => {
    const storedScrollTop = scrollByTabRef.current[activeFeedTab] ?? lastScrollTopRef.current;
    setCreatePostOpen(false);
    window.requestAnimationFrame(() => { setFeedScrollTop(storedScrollTop); });
  }, [activeFeedTab, setFeedScrollTop]);

  const openResourceUpload = useCallback(() => {
    setCreateActionsOpen(false);
    openUpload();
  }, [openUpload]);

  const handlePostCreated = useCallback(
    (item: StudentDashboardFeedItem) => {
      setFeedPages((pages) => {
        const addItem = (tab: FeedTabId): FeedPageState => ({
          ...pages[tab],
          error: null,
          hasFetched: true,
          items: dedupeFeedItems([item, ...pages[tab].items]),
          status: "ready",
        });
        return {
          ...pages,
          "my-university": addItem("my-university"),
          ...(activeFeedTab === "across-universities"
            ? { "across-universities": addItem("across-universities") }
            : {}),
        };
      });
      setPendingRefresh(null);
      setActiveFeedItemId(item.id);
      window.requestAnimationFrame(() => { setFeedScrollTop(0); });
    },
    [activeFeedTab, setFeedScrollTop],
  );

  const openPost = useCallback(
    (post: StudentPost, options?: { commentsActive?: boolean }) => {
      const currentScrollTop = getFeedScrollTop();
      const commentsActive = Boolean(options?.commentsActive);
      scrollByTabRef.current[activeFeedTab] = currentScrollTop;
      lastScrollTopRef.current = currentScrollTop;
      writeStudentPostSnapshot(post);
      setSelectedPost({ commentsActive, post });
      if (commentsActive) {
        const params = new URLSearchParams({ resourceId: post.id });
        void clientRateLimitedFetch(
          `/api/student/comments?${params.toString()}`,
          { cache: "no-store" },
          { dedupe: true, key: `student-comments:${post.id}`, limit: 80, minIntervalMs: 0, windowMs: 10_000 },
        )
          .then(async (response) => {
            const payload = (await response.json().catch(() => null)) as { comments?: StudentPostComment[] } | null;
            if (response.ok && payload?.comments) writeStudentCommentsSnapshot(post.id, payload.comments);
          })
          .catch(() => {});
      }
    },
    [activeFeedTab, getFeedScrollTop],
  );

  const closePost = useCallback(() => {
    const storedScrollTop = scrollByTabRef.current[activeFeedTab] ?? lastScrollTopRef.current;
    setSelectedPost(null);
    window.requestAnimationFrame(() => { setFeedScrollTop(storedScrollTop); });
  }, [activeFeedTab, setFeedScrollTop]);

  const handleFeedTabChange = useCallback(
    (tab: FeedTabId) => {
      if (tab === activeFeedTab) return;
      scrollByTabRef.current[activeFeedTab] = getFeedScrollTop();
      setPendingRefresh(null);
      setActiveFeedTab(tab);
      window.requestAnimationFrame(() => { setFeedScrollTop(scrollByTabRef.current[tab] ?? 0); });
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
        { dedupe: true, key: `student-home-feed-refresh:${tab}`, limit: 6, minIntervalMs: 8_000, windowMs: 60_000 },
      );
      if (!response.ok) return;
      const payload = (await response.json()) as FeedApiResponse;
      const nextFirstId = payload.items[0]?.id;
      if (nextFirstId && nextFirstId !== currentFirstId) setPendingRefresh(payload);
    } catch {
      // Refresh checks are secondary.
    }
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => { void checkForFreshFeed(); }, 60_000);
    return () => window.clearInterval(interval);
  }, [checkForFreshFeed]);

  const applyPendingRefresh = useCallback(() => {
    if (!pendingRefresh) return;
    setFeedPages((pages) => ({
      ...pages,
      [activeFeedTab]: {
        error: null, hasFetched: true, showingOlder: false,
        items: dedupeFeedItems(pendingRefresh.items),
        nextCursor: pendingRefresh.nextCursor, status: "ready",
      },
    }));
    setPendingRefresh(null);
    window.requestAnimationFrame(() => { setFeedScrollTop(0); });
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
          { cache: "no-store" },
          { dedupe: true, key: "student-home-right-rail", limit: 6, minIntervalMs: 500, windowMs: 30_000 },
        );
        const payload = (await response.json().catch(() => null)) as { rightRail?: StudentDashboardRightRailData } | null;
        if (!response.ok || !payload?.rightRail || cancelled) return;
        setRightRail(payload.rightRail);
      } catch {
        // Right rail is secondary.
      }
    }
    const schedule = (callback: IdleRequestCallback): number | ReturnType<typeof setTimeout> =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(callback, { timeout: 1800 })
        : globalThis.setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 0 }), 250);
    const cancel = (handle: number | ReturnType<typeof setTimeout>) => {
      if ("cancelIdleCallback" in window) { window.cancelIdleCallback(handle as number); return; }
      globalThis.clearTimeout(handle);
    };
    const handle = schedule(() => { void loadRightRail(); });
    return () => { cancelled = true; cancel(handle); };
  }, []);

  useEffect(() => {
    const schedule = (callback: IdleRequestCallback): number | ReturnType<typeof setTimeout> =>
      "requestIdleCallback" in window
        ? window.requestIdleCallback(callback)
        : globalThis.setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 0 }), 1);
    const cancel = (handle: number | ReturnType<typeof setTimeout>) => {
      if ("cancelIdleCallback" in window) { window.cancelIdleCallback(handle as number); return; }
      globalThis.clearTimeout(handle);
    };
    const handle = schedule(() => {
      const page = feedPagesRef.current["across-universities"];
      if (!page.hasFetched && page.status === "idle") {
        void loadFeedPage("across-universities", "replace");
      }
    });
    return () => cancel(handle);
  }, [acrossUniversitiesFeedPage.hasFetched, acrossUniversitiesFeedPage.status, loadFeedPage]);

  useEffect(() => {
    persistFeedSession("immediate");
  }, [activeFeedTab, feedPages, persistFeedSession]);

  return (
    <div className="relative bg-[#f5f5f5] pb-[7rem] dark:bg-[#0d0d0d] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      {/* Mobile header */}
      <MobileFeedHeader
        activeFeedTab={activeFeedTab}
        chromeHidden={chromeHidden}
        onAccountOpen={accountDrawer.open}
        onFeedTabChange={handleFeedTabChange}
        viewer={viewer}
      />

      {/* Body */}
      <div className="pt-[128px] md:flex md:min-h-0 md:flex-1 md:overflow-hidden md:pt-0">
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
            onUploadOpen={openCreateActions}
            onViewOlder={handleViewOlderPosts}
            showUniversity={showUniversity}
            viewer={viewer}
          />
          {rightRail ? <DesktopRightRail rightRail={rightRail} /> : <DesktopRightRailSkeleton />}
        </div>
      </div>

      {/* Mobile FAB */}
      <button
        type="button"
        onClick={openCreateActions}
        aria-label="Create or upload resource"
        className="fixed bottom-[5.65rem] right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-slate-950 text-white shadow-[0_8px_20px_rgba(15,23,42,0.22)] transition-all duration-200 hover:scale-105 hover:bg-slate-800 active:scale-95 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 md:hidden"
      >
        <SquarePen className="h-5 w-5" strokeWidth={2.5} />
      </button>

      {createActionsOpen ? (
        <CreateActionChooser
          onClose={closeCreateActions}
          onCreatePost={openCreatePost}
          onUploadResource={openResourceUpload}
        />
      ) : null}
      {createPostOpen ? (
        <CreatePostComposer
          onClose={closeCreatePost}
          onCreated={handlePostCreated}
        />
      ) : null}
      <UploadLayer onClose={closeUpload} onRetry={openUpload} uploadOpen={uploadOpen} uploadOptions={uploadOptions} />
      <PostOverlay onClose={closePost} selectedPost={selectedPost} />
    </div>
  );
}
