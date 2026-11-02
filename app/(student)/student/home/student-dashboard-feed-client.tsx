"use client";
import { StudentDiscussionsLoading } from "../_components/student-discussions-loading";
import { StudentAvatar } from "../_components/student-avatar";

import { StudentFeedCard, buildQuizSagePrompt, toneConfig } from "../_components/student-feed-card";
import type { StudentDashboardFeedItem, StudentDashboardViewer } from "../_components/student-feed-card";
export type { StudentDashboardFeedItem, StudentDashboardViewer } from "../_components/student-feed-card";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MutableRefObject, RefObject } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowUpFromLine, RefreshCw, BarChart3, BookOpenText, Check, SquarePen, MessageCircle, Building2, TrendingUp, UsersRound, FileImage, Globe2, Link2, ListChecks, Type, CalendarDays, X } from "lucide-react";





import { useStudentAccountDrawer } from "../_components/student-account-drawer";
import { StudentNotificationsTrigger } from "../_components/student-notifications";

import { useStudentMobileNavVisibility } from "../_components/use-student-mobile-nav-visibility";
import { writeStudentCommentsSnapshot, writeStudentPostSnapshot } from "../_components/student-post-transfer";
import type { StudentPost, StudentPostComment } from "../_components/student-post-data";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";
import { useToast } from "@/components/providers/toast-provider";
import type { StudentResourceUploadCourseOption } from "@/lib/student-resource-upload-options";
import { Dialog } from "radix-ui";


const StudentDashboardUploadClient = dynamic(
  () =>
    import("./student-dashboard-upload-client").then(
      (mod) => mod.StudentDashboardUploadClient,
    ),
  { loading: () => null, ssr: false },
);

const FeedSageClient = dynamic(
  () => import("../tools/sage-client").then((mod) => mod.SageClient),
  { ssr: false, loading: () => <div role="status" className="flex h-full items-center justify-center text-sm text-slate-500">Opening Sage...</div> },
);

type FeedSageTarget = { id: string; resourceId?: string; prefill?: string };

const StudentPostPage = dynamic(
  () =>
    import("../_components/student-post-page").then(
      (mod) => mod.StudentPostPage,
    ),
  { loading: () => <StudentDiscussionsLoading />, ssr: false },
);

type FeedTab = {
  id: "my-university" | "for-you";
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

type FeedTabId = FeedTab["id"];
type FeedPageState = {
  fetchedAt: number;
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
  showingOlder?: boolean;
};

type StoredFeedSession = {
  activeFeedTab: FeedTabId;
  feedPages: Record<FeedTabId, FeedPageState>;
  savedAt?: number;
  scrollByTab?: Partial<Record<FeedTabId, number>>;
  scrollTop: number;
};

const feedSessionKeyPrefix = "studora:student-home-feed:v5";
const feedSessionMaxAgeMs = 10 * 60 * 1000;
const feedFreshnessMs = 120_000;
const maxStoredFeedItemsPerTab = 48;
const feedImpressionDwellMs = 4000;
const feedImpressionMinRatio = 0.75;
const feedImpressionMinWidthRatio = 0.7;
const feedImpressionMinVisibleHeightPx = 180;
const feedImpressionBatchSize = 8;
const feedImpressionFlushDelayMs = 900;

function getFeedSessionKey(userId: string) {
  return `${feedSessionKeyPrefix}:${userId}`;
}

const feedTabs: FeedTab[] = [
  { id: "for-you", label: "For you", icon: Globe2 },
  { id: "my-university", label: "My university", icon: Building2 },
];

const emptyFeedState = (): FeedPageState => ({
  fetchedAt: 0,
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
    "my-university": emptyFeedState(),
    "for-you": initialFeed
      ? {
          fetchedAt: Date.now(),
          error: null,
          hasFetched: true,
          showingOlder: Boolean(initialFeed.showingOlder),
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
  if (!page || !Number.isFinite(page.fetchedAt) || page.fetchedAt > Date.now() || Date.now() - page.fetchedAt >= feedSessionMaxAgeMs) return emptyFeedState();
  // A truncated list would retain a cursor past omitted posts. Refetch instead.
  if (page.items?.length > maxStoredFeedItemsPerTab) return emptyFeedState();
  const items = Array.isArray(page.items)
    ? dedupeFeedItems(page.items).slice(0, maxStoredFeedItemsPerTab)
    : [];
  const status =
    page.status === "loading" ? (items.length > 0 ? "ready" : "idle") : page.status;
  return {
    fetchedAt: page.fetchedAt,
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
    "for-you": normalizeStoredFeedPage(feedPages["for-you"]),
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
      typeof parsed.savedAt !== "number" || !Number.isFinite(parsed.savedAt) ||
      parsed.savedAt > Date.now() || Date.now() - parsed.savedAt >= feedSessionMaxAgeMs
    ) {
      window.sessionStorage.removeItem(key);
      return null;
    }
    if (
      parsed.activeFeedTab !== "my-university" &&
      parsed.activeFeedTab !== "for-you"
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

// ── Viewer avatar ─────────────────────────────────────────────────────────────
function ViewerAvatar({ viewer, className }: { viewer: StudentDashboardViewer; className: string }) {
 return <span className={className}><StudentAvatar name="Your" imageUrl={viewer.imageUrl} initials={viewer.initials} size={className.includes('34px') ? 34 : 40} subscriptionBadge={viewer.subscriptionBadge} /></span>;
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
    <div className="fixed inset-0 z-[140] flex h-dvh flex-col justify-end bg-black/25 px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 backdrop-blur-sm md:items-center md:justify-center md:p-6">
      <div className="max-h-[calc(100dvh-1.5rem)] w-full animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)] overflow-y-auto rounded-[32px] border border-slate-200/80 bg-white p-6 shadow-[0_-16px_40px_rgba(15,23,42,0.16)] dark:border-white/[0.08] dark:bg-[#111] md:max-w-[420px] md:shadow-[0_16px_48px_rgba(0,0,0,0.28)]">
        <div className="mb-5 flex items-center justify-between">
          <p className="text-xl font-bold text-slate-900 dark:text-white">
            Add to Studora
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
          >
            <X className="h-4 w-4" strokeWidth={2.3} />
          </button>
        </div>
        <div className="grid gap-3">
          <button
            type="button"
            onClick={onCreatePost}
            className="flex items-center gap-4 rounded-[28px] border border-transparent bg-slate-100 px-4 py-4 text-left transition hover:border-slate-300 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:border-white/[0.14] dark:hover:bg-white/[0.07]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[#1d9bf0] dark:bg-sky-400/10 dark:text-sky-400">
              <MessageCircle className="h-5 w-5" strokeWidth={2} />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-bold text-slate-900 dark:text-white">
                Create post
              </span>
              <span className="mt-0.5 block text-[13px] font-normal text-slate-500 dark:text-slate-500">
                Discussion, poll, or quiz
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={onUploadResource}
            className="flex items-center gap-4 rounded-[28px] border border-transparent bg-slate-100 px-4 py-4 text-left transition hover:border-slate-300 hover:bg-slate-100 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:border-white/[0.14] dark:hover:bg-white/[0.07]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <BookOpenText className="h-5 w-5" strokeWidth={2} />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-bold text-slate-900 dark:text-white">
                Upload resource
              </span>
              <span className="mt-0.5 block text-[13px] font-normal text-slate-500 dark:text-slate-500">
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
}: {
  onClose: () => void;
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
        resourceId?: string;
        status?: "submitted";
      };

      if (!response.ok || payload.status !== "submitted") {
        throw new Error(payload.error ?? "Could not send this post.");
      }

      showToast({
        description: "Your post was sent.",
        title: "Post sent",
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
    <div className="fixed inset-0 z-[141] flex h-dvh flex-col justify-end bg-black/45 px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-6 backdrop-blur-sm md:items-center md:justify-center md:bg-black/30 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 max-h-[90dvh] w-full flex-1 flex-col overflow-hidden rounded-[32px] bg-[#f5f5f5] pb-[env(safe-area-inset-bottom,0px)] dark:bg-[#0d0d0d] md:max-h-[min(720px,calc(100dvh-3rem))] md:max-w-[560px] md:flex-none md:overflow-hidden md:rounded-[22px] md:border md:border-slate-200/80 md:bg-white md:pb-0 md:shadow-[0_16px_48px_rgba(15,23,42,0.16)] dark:md:border-white/[0.08] dark:md:bg-[#111]">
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
    <aside className="hidden h-full min-w-0 flex-1 overflow-y-auto border-l border-slate-200/80 px-4 py-4 dark:border-white/[0.06] lg:block [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                    {Number.parseFloat(trend.posts.replace(/,/g, "")) > 0 ? trend.posts : null}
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
    <aside className="hidden h-full min-w-0 flex-1 overflow-y-auto border-l border-slate-200/80 px-4 py-4 dark:border-white/[0.06] lg:block">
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

function EmptyFeed({ tab, onRefresh, onViewOlder, showingOlder }: { tab: FeedTab["id"]; onRefresh: () => void; onViewOlder: () => void; showingOlder: boolean }) {
  const message =
    tab === "for-you"
      ? "No posts to show yet. Check back for new posts from across universities."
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
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" onClick={onRefresh} className="min-h-10 rounded-full border border-slate-200 px-4 text-xs font-semibold dark:border-white/15">Refresh feed</button>
          {!showingOlder ? <button type="button" onClick={onViewOlder} className="min-h-10 rounded-full bg-slate-950 px-4 text-xs font-semibold text-white dark:bg-white dark:text-black">View older posts</button> : null}
        </div>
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
    <div className="border-b border-slate-200/80 bg-white px-3 py-3 dark:border-white/[0.06] dark:bg-transparent">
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
          <div className="mt-3 h-[72px] rounded-md bg-slate-100 dark:bg-white/[0.06]" />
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
    <div className="fixed inset-0 z-[140] flex h-dvh flex-col justify-end bg-black/45 px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-6 backdrop-blur-sm md:items-center md:justify-center md:bg-black/30 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 max-h-[90dvh] w-full flex-1 flex-col overflow-hidden rounded-[32px] bg-[#f5f5f5] pb-[env(safe-area-inset-bottom,0px)] dark:bg-[#0d0d0d] md:max-h-[min(520px,calc(100dvh-3rem))] md:max-w-[520px] md:flex-none md:overflow-hidden md:rounded-[20px] md:border md:border-slate-200/80 md:bg-white md:pb-0 md:shadow-[0_16px_48px_rgba(15,23,42,0.16)] dark:md:border-white/[0.06] dark:md:bg-[#111]">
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
  onAccountOpen,
  onFeedTabChange,
  viewer,
}: {
  activeFeedTab: FeedTabId;
  onAccountOpen: () => void;
  onFeedTabChange: (tab: FeedTabId) => void;
  viewer: StudentDashboardViewer;
}) {
  return (
    <header
      className="fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#0d0d0d]/95 md:hidden"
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
          <span className="text-[24px] font-black tracking-[-0.05em] text-[#1d9bf0]">STUDORA</span>
        </Link>

        <StudentNotificationsTrigger
          className="relative flex h-[34px] w-[34px] items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
          iconClassName="h-[18px] w-[18px]"
          dotClassName="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-[#f5f5f5] bg-emerald-400 dark:border-[#0d0d0d]"
        />
      </div>

      {/* Tab bar */}
      <nav
        className="grid h-12 grid-cols-2 items-stretch"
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
  onOpenSage,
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
  onOpenSage: (item: StudentDashboardFeedItem) => void;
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
          <StudentFeedCard
            key={`${activeFeedTab}-${item.href}-${item.viewerPollVoteOptionId ?? ""}-${item.viewerQuizAnswer?.optionId ?? ""}`}
            active={activeFeedItemId === item.id}
            item={item}
            onOpenPost={onOpenPost}
            onOpenSage={onOpenSage}
            showUniversity={showUniversity}
            viewer={viewer}
          />
        ))
      ) : (
        <EmptyFeed tab={activeFeedTab} onRefresh={() => onRetry("replace")} onViewOlder={onViewOlder} showingOlder={activeFeedPage.showingOlder} />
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
  onOpenSage,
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
  onOpenSage: (item: StudentDashboardFeedItem) => void;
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
      className="relative min-w-0 flex-1 md:h-full md:overflow-y-auto lg:w-[min(600px,calc(100%_-_320px))] lg:flex-none md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden"
    >
      <FeedRefreshBar count={newPostCount} onClick={onRefresh} />
      <DesktopFeedTabs activeFeedTab={activeFeedTab} onFeedTabChange={onFeedTabChange} />
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-slate-200/60 bg-white px-3 text-xs dark:border-white/[0.06] dark:bg-[#0d0d0d]">
        <span className="text-slate-500 dark:text-slate-400">{activeFeedPage.showingOlder ? "Showing older posts" : "Latest posts"}</span>
        <button type="button" onClick={() => onRetry("replace")} disabled={activeFeedPage.status === "loading"} className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-950 disabled:opacity-50 dark:text-slate-300 dark:hover:text-white"><RefreshCw className={`h-3.5 w-3.5 ${activeFeedPage.status === "loading" ? "motion-safe:animate-spin" : ""}`} />Refresh</button>
      </div>
      <DesktopComposer onUploadOpen={onUploadOpen} viewer={viewer} />
      <StudentFeedList
        activeFeedItemId={activeFeedItemId}
        activeFeedItems={activeFeedItems}
        activeFeedPage={activeFeedPage}
        activeFeedTab={activeFeedTab}
        loadMoreRef={loadMoreRef}
        onOpenPost={onOpenPost}
            onOpenSage={onOpenSage}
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
  if (selectedPost.commentsActive) {
    return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[85] bg-black/45 backdrop-blur-sm" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-x-3 bottom-[max(16px,env(safe-area-inset-bottom))] z-[86] h-[min(82dvh,760px)] overflow-hidden rounded-[32px] bg-white outline-none dark:bg-[#111] sm:inset-x-auto sm:left-1/2 sm:bottom-auto sm:top-1/2 sm:w-[min(560px,calc(100vw-32px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
          <Dialog.Title className="sr-only">Discussions</Dialog.Title>
          <StudentPostPage key={selectedPost.post.id} initialPost={selectedPost.post} initialCommentsActive mode="comments" onClose={onClose} postId={selectedPost.post.id} showRightRail={false} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>;
  }


  return (
    <div className="fixed inset-0 z-[70] flex items-end bg-black/45 px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-6 backdrop-blur-sm md:absolute md:inset-0 md:block md:overflow-hidden md:bg-[#f5f5f5] md:p-0 dark:md:bg-[#0d0d0d]">
      <div className="h-[88dvh] w-full overflow-y-auto rounded-[32px] animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)] md:h-full md:rounded-none">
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
  sessionReady,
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
  sessionReady: boolean;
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

  useLayoutEffect(() => {
    const feedElement = feedRef.current;
    const storedSession = storedFeedSessionRef.current;
    if (!sessionReady || !feedElement || !storedSession || restoredScrollRef.current) return;
    const storedScrollTop =
      storedSession.scrollByTab?.[activeFeedTab] ??
      (storedSession.activeFeedTab === activeFeedTab ? storedSession.scrollTop : 0);
    if (activeFeedItems.length === 0 || storedScrollTop <= 0) return;
    setFeedScrollTop(storedScrollTop);
    restoredScrollRef.current = true;
  }, [activeFeedItems.length, activeFeedTab, feedRef, sessionReady, setFeedScrollTop, storedFeedSessionRef]);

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
      if (getScrollProgress() > 0.5 && !activeFeedPage.error && activeFeedPage.nextCursor && activeFeedPage.status !== "loading") {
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
    activeFeedPage.error, activeFeedPage.nextCursor, activeFeedPage.status, activeFeedTab,
    feedRef, lastScrollTopRef, loadFeedPage, persistFeedSession, scrollByTabRef,
  ]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const feedElement = feedRef.current;
    if (!sentinel || activeFeedPage.error || !activeFeedPage.nextCursor || activeFeedPage.status === "loading") return;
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
  }, [activeFeedPage.error, activeFeedPage.nextCursor, activeFeedPage.status, activeFeedTab, feedRef, loadFeedPage, loadMoreRef]);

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
export function StudentDashboardFeedClient(props: {
  initialFeed?: FeedApiResponse;
  viewer: StudentDashboardViewer;
}) {
  return <StudentDashboardFeedSession key={props.viewer.userId} {...props} />;
}

function StudentDashboardFeedSession({
  initialFeed,
  viewer,
}: {
  initialFeed?: FeedApiResponse;
  viewer: StudentDashboardViewer;
}) {
  const accountDrawer = useStudentAccountDrawer();
  const [sessionReady, setSessionReady] = useState(false);
  const feedSessionKey = getFeedSessionKey(viewer.userId);
  const storedFeedSessionRef = useRef<StoredFeedSession | null>(null);
  const restoredFeedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    try {
      window.sessionStorage.removeItem("studora:guest-return");
    } catch { /* Normal home navigation still works without session storage. */ }
  }, []);
  const [activeFeedTab, setActiveFeedTab] = useState<FeedTabId>("for-you");
  const [feedPages, setFeedPages] = useState<Record<FeedTabId, FeedPageState>>(
    () => getEmptyFeedPages(initialFeed),
  );
  useEffect(() => {
    const hidePost = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      setFeedPages((pages) => ({
        "for-you": { ...pages["for-you"], items: pages["for-you"].items.filter((item) => item.id !== id) },
        "my-university": { ...pages["my-university"], items: pages["my-university"].items.filter((item) => item.id !== id) },
      }));
    };
    window.addEventListener("studora-feed-hidden", hidePost);
    return () => window.removeEventListener("studora-feed-hidden", hidePost);
  }, []);
  const [sageTarget, setSageTarget] = useState<FeedSageTarget | null>(null);
  const [rightRail, setRightRail] = useState<StudentDashboardRightRailData | null>(null);
  const [activeFeedItemId, setActiveFeedItemId] = useState<string | null>(
    initialFeed?.items[0]?.id ?? null,
  );
  const [createActionsOpen, setCreateActionsOpen] = useState(false);
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<SelectedPostState | null>(null);
  const [pendingRefresh, setPendingRefresh] = useState<FeedApiResponse | null>(null);

  const activeFeedPage = feedPages[activeFeedTab];
  const universityFeedPage = feedPages["my-university"];
  const activeFeedItems = activeFeedPage.items;
  const pendingRefreshCount = pendingRefresh
    ? Math.max(1, (() => {
        const currentFirstId = activeFeedItems[0]?.id;
        if (!currentFirstId) return pendingRefresh.items.length;
        const currentFirstIndex = pendingRefresh.items.findIndex((item) => item.id === currentFirstId);
        return currentFirstIndex > 0 ? currentFirstIndex : pendingRefresh.items.length;
      })())
    : 0;
  const showUniversity = activeFeedTab === "for-you";

  const feedRef = useRef<HTMLDivElement>(null);
  const activeFeedTabRef = useRef(activeFeedTab);
  const feedPagesRef = useRef(feedPages);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const inFlightFeedRequestsRef = useRef<Set<string>>(new Set());
  const lastScrollTopRef = useRef(0);
  const storageWriteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollByTabRef = useRef<Record<FeedTabId, number>>({
    "for-you": storedFeedSessionRef.current?.scrollByTab?.["for-you"] ?? 0,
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
      if (!sessionReady) return;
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
    [feedSessionKey, sessionReady],
  );

  useLayoutEffect(() => {
    // A new server payload must not restore an older snapshot over the live list.
    if (restoredFeedKeyRef.current === feedSessionKey) return;
    restoredFeedKeyRef.current = feedSessionKey;
    const storedSession = readStoredFeedSession(feedSessionKey);
    setSessionReady(true);
    if (!storedSession) return;
    // Prefer server data when the stored first page has expired.
    if (!storedSession.feedPages["for-you"].hasFetched && initialFeed) {
      storedSession.feedPages["for-you"] = getEmptyFeedPages(initialFeed)["for-you"];
    }
    storedFeedSessionRef.current = storedSession;
    scrollByTabRef.current = {
      "for-you": storedSession.scrollByTab?.["for-you"] ?? 0,
      "my-university":
        storedSession.scrollByTab?.["my-university"] ??
        (storedSession.activeFeedTab === "my-university" ? storedSession.scrollTop : 0),
    };
    lastScrollTopRef.current = storedSession.scrollTop;
    setActiveFeedTab(storedSession.activeFeedTab);
    setFeedPages(storedSession.feedPages);
  }, [feedSessionKey, initialFeed]);

  useEffect(
    () => () => {
      if (storageWriteTimeoutRef.current) clearTimeout(storageWriteTimeoutRef.current);
    },
    [],
  );

  const loadFeedPage = useCallback(
    async (tab: FeedTabId, mode: "append" | "replace", options: { includeSeen?: boolean } = {}) => {
      if (!sessionReady) return;
      const current = feedPagesRef.current[tab];
      if (mode === "replace" && activeFeedTabRef.current === tab) setPendingRefresh(null);
      const includeSeen = Boolean(options.includeSeen || (mode === "append" && current.showingOlder));
      const cursor = mode === "append"
        ? includeSeen && !current.showingOlder ? null : current.nextCursor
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
          { dedupe: true, key: `student-home-feed:${viewer.userId}:${requestKey}`, limit: 18, minIntervalMs: 200, windowMs: 10_000 },
        );
        if (!response.ok) throw new Error("The latest resources could not be fetched.");
        const payload = (await response.json()) as FeedApiResponse;
        setFeedPages((pages) => ({
          ...pages,
          [tab]: {
            fetchedAt: mode === "replace" ? Date.now() : current.fetchedAt,
            error: null,
            hasFetched: true,
            showingOlder: Boolean(payload.showingOlder || includeSeen || (mode === "append" && pages[tab].showingOlder)),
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
    [sessionReady, viewer.userId],
  );

  const { getFeedScrollTop, setFeedScrollTop } = useStudentFeedScroll({
    activeFeedItems, activeFeedPage, activeFeedTab, feedRef,
    lastScrollTopRef, loadFeedPage, loadMoreRef, persistFeedSession,
    scrollByTabRef, setActiveFeedItemId, storedFeedSessionRef, sessionReady,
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
          { dedupe: true, key: `student-comments:${post.viewerUserId}:${post.id}`, limit: 80, minIntervalMs: 0, windowMs: 10_000 },
        )
          .then(async (response) => {
            const payload = (await response.json().catch(() => null)) as { comments?: StudentPostComment[] } | null;
            if (response.ok && payload?.comments) writeStudentCommentsSnapshot(post.id, payload.comments, post.viewerUserId);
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

  const openSage = useCallback((item: StudentDashboardFeedItem) => {
    setSageTarget({ id: item.id, resourceId: item.kind === "RESOURCE" ? item.id : undefined, prefill: item.kind === "QUIZ" ? buildQuizSagePrompt(item) : undefined });
  }, []);
  const closeSage = useCallback(() => setSageTarget(null), []);

  // Unmount hidden chat work when switching to a narrow window.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const handleResize = () => { if (!desktop.matches) setSageTarget(null); };
    desktop.addEventListener("change", handleResize);
    return () => desktop.removeEventListener("change", handleResize);
  }, []);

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
    if (!sessionReady || feedPagesRef.current[tab].status !== "ready") return;
    if (Date.now() - feedPagesRef.current[tab].fetchedAt < feedFreshnessMs) return;
    try {
      const params = new URLSearchParams({ limit: "12", tab });
      const response = await clientRateLimitedFetch(
        `/api/student/home-feed?${params.toString()}`,
        { cache: "no-store" },
        { dedupe: true, key: `student-home-feed-refresh:${viewer.userId}:${tab}`, limit: 6, minIntervalMs: 8_000, windowMs: 60_000 },
      );
      if (!response.ok) return;
      const payload = (await response.json()) as FeedApiResponse;
      if (payload.showingOlder) return;
      const nextFirstId = payload.items[0]?.id;
      const currentItems = feedPagesRef.current[tab].items;
      const detailsChanged = payload.items.some((item) => {
        const currentItem = currentItems.find((current) => current.id === item.id);
        return currentItem && JSON.stringify(currentItem) !== JSON.stringify(item);
      });
      if (activeFeedTabRef.current === tab && (nextFirstId !== currentFirstId || detailsChanged)) setPendingRefresh(payload);
      setFeedPages((pages) => ({ ...pages, [tab]: { ...pages[tab], fetchedAt: Date.now() } }));
    } catch {
      // Refresh checks are secondary.
    }
  }, [sessionReady, viewer.userId]);

  useEffect(() => {
    if (!sessionReady) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void checkForFreshFeed();
    };
    refresh();
    const interval = window.setInterval(refresh, feedFreshnessMs);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [activeFeedTab, checkForFreshFeed, sessionReady]);

  const applyPendingRefresh = useCallback(() => {
    if (!pendingRefresh) return;
    setFeedPages((pages) => ({
      ...pages,
      [activeFeedTab]: {
        fetchedAt: Date.now(),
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
          { dedupe: true, key: `student-home-right-rail:${viewer.userId}`, limit: 6, minIntervalMs: 500, windowMs: 30_000 },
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
  }, [viewer.userId]);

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
      const page = feedPagesRef.current["my-university"];
      if (!page.hasFetched && page.status === "idle") {
        void loadFeedPage("my-university", "replace");
      }
    });
    return () => cancel(handle);
  }, [universityFeedPage.hasFetched, universityFeedPage.status, loadFeedPage]);

  useEffect(() => {
    persistFeedSession("immediate");
  }, [activeFeedTab, feedPages, persistFeedSession]);

  useEffect(() => {
    const flush = () => persistFeedSession("immediate");
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [persistFeedSession]);

  return (
    <div className="relative bg-[#f5f5f5] pb-[7rem] dark:bg-[#0d0d0d] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      {/* Mobile header */}
      <MobileFeedHeader
        activeFeedTab={activeFeedTab}
        onAccountOpen={accountDrawer.open}
        onFeedTabChange={handleFeedTabChange}
        viewer={viewer}
      />

      {/* Body */}
      <div className="pt-[100px] md:flex md:min-h-0 md:flex-1 md:overflow-hidden md:pt-0">
        <div className="md:flex md:h-full md:w-full">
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
            onOpenSage={openSage}
            onRefresh={applyPendingRefresh}
            onRetry={(mode) => void loadFeedPage(activeFeedTab, mode)}
            onUploadOpen={openCreateActions}
            onViewOlder={handleViewOlderPosts}
            showUniversity={showUniversity}
            viewer={viewer}
          />
          {sageTarget ? (
            <aside aria-label="Sage study assistant" className="hidden h-full min-w-0 flex-1 overflow-hidden border-l border-slate-200/80 dark:border-white/[0.06] lg:block">
              <FeedSageClient key={sageTarget.id} embedded initialResourceId={sageTarget.resourceId} initialPrompt={sageTarget.prefill} onClose={closeSage} />
            </aside>
          ) : rightRail ? <DesktopRightRail rightRail={rightRail} /> : <DesktopRightRailSkeleton />}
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
        />
      ) : null}
      <UploadLayer onClose={closeUpload} onRetry={openUpload} uploadOpen={uploadOpen} uploadOptions={uploadOptions} />
      <PostOverlay onClose={closePost} selectedPost={selectedPost} />
    </div>
  );
}
