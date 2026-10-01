"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bookmark, Eye } from "lucide-react";
import { StudentFeedCard } from "./student-feed-card";
import { StudentAccountMenuTrigger } from "./student-account-drawer";
import type { StudentBookmarkedPost } from "./student-bookmarks-data";
import { StudentCourseStatChip } from "./student-course-stat-chip";
import { StudentNotificationsTrigger } from "./student-notifications";
import {
  buildStudentFeedItem,
  writeStudentCommentsSnapshot,
  writeStudentPostSnapshot,
} from "./student-post-transfer";
import type {
  StudentPost,
  StudentPostComment,
} from "./student-post-data";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

const StudentPostPage = dynamic(
  () =>
    import("./student-post-page").then((mod) => mod.StudentPostPage),
  { loading: () => <PostOverlayLoading />, ssr: false },
);

function PostOverlayLoading() {
  return (
    <div className="fixed inset-0 z-[70] bg-black/35 backdrop-blur-sm">
      <div className="ml-auto flex h-full w-full max-w-[720px] flex-col bg-[var(--student-surface)] shadow-2xl">
        <div className="h-16 border-b border-[var(--student-border)]" />
        <div className="space-y-4 p-4">
          <div className="h-7 w-2/3 animate-pulse rounded-full bg-[var(--student-surface-alt)]" />
          <div className="h-24 animate-pulse rounded-2xl bg-[var(--student-surface-alt)]" />
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--student-surface-alt)]" />
        </div>
      </div>
    </div>
  );
}

function compactLabelToNumber(label: string) {
  const normalized = label.trim().toLowerCase().replace(/,/g, "");
  const match = normalized.match(/^([\d.]+)\s*([km])?$/);

  if (!match) return 0;

  const value = Number(match[1]);
  if (!Number.isFinite(value)) return 0;

  if (match[2] === "m") return Math.round(value * 1_000_000);
  if (match[2] === "k") return Math.round(value * 1_000);

  return Math.round(value);
}

function getFileType(item: StudentBookmarkedPost) {
  const fileName = item.previewTitle || item.title;
  const extension = fileName.split(".").pop();

  if (!extension || extension === fileName) return "PDF";

  return extension.slice(0, 5).toUpperCase();
}

function buildBookmarkedPostSnapshot({
  item,
  viewerImageUrl,
  viewerInitials,
  viewerUserId,
}: {
  item: StudentBookmarkedPost;
  viewerImageUrl: string | null;
  viewerInitials: string;
  viewerUserId: string;
}): StudentPost {
  return {
    id: item.id,
    authorMeta: item.category,
    author: item.author,
    authorId: null,
    authorImageUrl: item.authorImageUrl,
    authorProfileHref: item.authorProfileHref,
    authorVerified: item.authorVerified,
    avatarInitials: item.authorInitials,
    badge: item.badge,
    category: item.category,
    comments: item.comments,
    commentCount: compactLabelToNumber(item.comments),
    commentsList: [],
    courseTitle: item.category,
    description: item.description,
    fileName: item.previewTitle || item.title,
    fileSize: item.fileSize,
    fileType: getFileType(item),
    handle: item.authorHandle,
    likes: item.likes,
    viewerLiked: item.viewerLiked,
    viewerBookmarked: true,
    pages: item.pages,
    postedAt: item.timeAgo,
    previewHref: item.previewHref,
    relatedResources: [],
    reposts: item.reposts,
    tags: [item.category, item.badge, item.universityName].filter(Boolean).slice(0, 5),
    timestamp: item.category,
    title: item.title,
    topContributors: [],
    universityName: item.universityName,
    universityId: item.universityId,
    views: item.views,
    viewerImageUrl,
    viewerInitials,
    viewerUserId,
    kind: "RESOURCE",
    mediaUrl: null,
    pollOptions: [],
    quizOptions: [],
    viewerPollVoteOptionId: null,
    viewerQuizAnswer: null,
  };
}

function BookmarkCard({ item, onRemoved, onOpenPost, viewerUserId, viewerImageUrl, viewerInitials }: {
  item: StudentBookmarkedPost;
  onRemoved: (id: string) => void;
  onOpenPost: (post: StudentPost, options?: { commentsActive?: boolean }) => void;
  viewerUserId: string;
  viewerImageUrl: string | null;
  viewerInitials: string;
}) {
  const post = buildBookmarkedPostSnapshot({ item, viewerUserId, viewerImageUrl, viewerInitials });
  return (
    <StudentFeedCard
      active={false}
      item={buildStudentFeedItem(post)}
      showUniversity
      viewer={{ userId: viewerUserId, imageUrl: viewerImageUrl, initials: viewerInitials }}
      onOpenPost={onOpenPost}
      onBookmarkChange={(bookmarked) => { if (!bookmarked) onRemoved(item.id); }}
    />
  );
}

function EmptyBookmarks() {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center px-8 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]">
        <Bookmark className="h-7 w-7" strokeWidth={2.2} />
      </div>
      <h2 className="mt-5 text-[21px] font-extrabold tracking-tight text-[var(--student-text)]">
        Save posts for later
      </h2>
      <p className="mt-2 max-w-[360px] text-[14px] leading-6 text-[var(--student-text-muted)]">
        Bookmark feed posts you want to revisit. Direct resource saves live in Clipped.
      </p>
    </div>
  );
}

export function StudentBookmarksClient({
  initialItems,
  initialNextCursor,
  initialTotalBookmarks,
  viewerImageUrl,
  viewerInitials,
  viewerUserId,
}: {
  initialItems: StudentBookmarkedPost[];
  initialNextCursor: string | null;
  initialTotalBookmarks: number;
  viewerImageUrl: string | null;
  viewerInitials: string;
  viewerUserId: string;
}) {
  const [items, setItems] = useState(initialItems);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [removedItem, setRemovedItem] = useState<StudentBookmarkedPost | null>(
    null,
  );
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [totalBookmarks, setTotalBookmarks] = useState(initialTotalBookmarks);
  const [selectedPost, setSelectedPost] = useState<{
    commentsActive: boolean;
    post: StudentPost;
  } | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const openPost = useCallback(
    (post: StudentPost, options?: { commentsActive?: boolean }) => {
      const commentsActive = Boolean(options?.commentsActive);

      writeStudentPostSnapshot(post);
      setSelectedPost({ commentsActive, post });

      if (commentsActive) {
        const params = new URLSearchParams({ resourceId: post.id });

        void clientRateLimitedFetch(
          `/api/student/comments?${params.toString()}`,
          { cache: "no-store" },
          {
            dedupe: true,
            key: `student-comments:${post.viewerUserId}:${post.id}`,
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
              writeStudentCommentsSnapshot(post.id, payload.comments, post.viewerUserId);
            }
          })
          .catch(() => {});
      }
    },
    [],
  );

  const loadMore = useCallback(async () => {
    if (!nextCursor || status === "loading") return;

    setStatus("loading");

    try {
      const params = new URLSearchParams({
        cursor: nextCursor,
        limit: "12",
      });
      const response = await clientRateLimitedFetch(
        `/api/student/bookmarks?${params.toString()}`,
        { cache: "no-store" },
        {
          dedupe: true,
          key: `student-bookmarks:${nextCursor}`,
          limit: 12,
          minIntervalMs: 250,
          windowMs: 10_000,
        },
      );
      const payload = (await response.json().catch(() => null)) as {
        items?: StudentBookmarkedPost[];
        nextCursor?: string | null;
      } | null;

      if (!response.ok || !payload?.items) {
        throw new Error("Bookmarks could not be loaded.");
      }

      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        const nextItems = payload.items?.filter((item) => !seen.has(item.id)) ?? [];

        return [...current, ...nextItems];
      });
      setNextCursor(payload.nextCursor ?? null);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }, [nextCursor, status]);

  async function restoreRemovedItem() {
    if (!removedItem) return;

    const item = removedItem;
    setRemovedItem(null);
    setTotalBookmarks((current) => current + 1);
    setItems((current) =>
      current.some((currentItem) => currentItem.id === item.id)
        ? current
        : [item, ...current],
    );

    try {
      const response = await clientRateLimitedFetch(
        "/api/student/post-bookmarks",
        {
          body: JSON.stringify({
            bookmarked: true,
            resourceId: item.id,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        },
        {
          key: `student-post-bookmark-restore:${item.id}`,
          limit: 10,
          minIntervalMs: 250,
          windowMs: 20_000,
        },
      );

      if (!response.ok) {
        throw new Error("Bookmark could not be restored.");
      }
    } catch {
      setTotalBookmarks((current) => Math.max(0, current - 1));
      setItems((current) =>
        current.filter((currentItem) => currentItem.id !== item.id),
      );
      setRemovedItem(item);
    }
  }

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !nextCursor || status === "loading") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "520px 0px" },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [loadMore, nextCursor, status]);

  const postOverlay = selectedPost
    ? createPortal(
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--student-app-bg)]">
          <div className="h-full min-h-full animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)]">
            <StudentPostPage
              key={selectedPost.post.id}
              postId={selectedPost.post.id}
              initialPost={selectedPost.post}
              initialCommentsActive={selectedPost.commentsActive}
              mode="overlay"
              onClose={() => setSelectedPost(null)}
            />
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <div className="min-h-full w-full max-w-full overflow-x-hidden bg-[var(--student-app-bg)] pb-[5.5rem] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="w-full max-w-full overflow-x-hidden md:flex md:min-h-0 md:flex-1 md:overflow-hidden">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[640px] min-w-0 overflow-x-hidden md:h-full md:min-h-0 md:max-w-[1180px] xl:max-w-[1280px]">
          <div className="grid min-h-[100dvh] min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)] overflow-x-hidden bg-[var(--student-surface)] md:h-full md:min-h-0 md:border-x md:border-[var(--student-border)]">
            <header className="sticky top-0 z-30 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 pb-4 pt-5 backdrop-blur-xl sm:px-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h1 className="min-w-0 text-[30px] font-black leading-none tracking-tight text-[var(--student-text)] sm:text-[34px]">
                    Bookmarks
                  </h1>

                  <div className="flex items-center gap-2.5 md:hidden">
                    <StudentNotificationsTrigger
                      className="relative inline-flex h-10 w-10 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                      iconClassName="h-[22px] w-[22px]"
                      dotClassName="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-[var(--student-accent)]"
                      srLabel="Open notifications"
                    />

                    <StudentAccountMenuTrigger
                      className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
                      size={36}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StudentCourseStatChip
                    value={String(totalBookmarks)}
                    label="total bookmarks"
                  />
                  <StudentCourseStatChip value="Posts" label="saved type" />
                </div>
              </div>
            </header>

            <main className="min-h-0 min-w-0 overflow-x-hidden md:overflow-y-auto md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden">
              {removedItem ? (
                <div className="sticky top-0 z-20 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 py-2.5 backdrop-blur-xl sm:px-5">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[var(--student-surface-alt)] px-3 py-2">
                    <p className="min-w-0 truncate text-[12px] font-semibold text-[var(--student-text-muted)]">
                      Removed from Bookmarks
                    </p>
                    <button
                      type="button"
                      onClick={() => void restoreRemovedItem()}
                      className="shrink-0 rounded-full px-3 py-1.5 text-[12px] font-black text-[var(--student-accent)] transition hover:bg-[var(--student-accent-soft)]"
                    >
                      Undo
                    </button>
                  </div>
                </div>
              ) : null}

              {items.length > 0 ? (
                items.map((item) => (
                  <BookmarkCard
                    key={item.id}
                    item={item}
                    onOpenPost={openPost}
                    onRemoved={(id) => {
                      setTotalBookmarks((current) => Math.max(0, current - 1));
                      setItems((current) => {
                        const removed = current.find((currentItem) => currentItem.id === id);
                        if (removed) setRemovedItem(removed);

                        return current.filter((currentItem) => currentItem.id !== id);
                      });
                    }}
                    viewerUserId={viewerUserId}
                    viewerImageUrl={viewerImageUrl}
                    viewerInitials={viewerInitials}
                  />
                ))
              ) : (
                <EmptyBookmarks />
              )}

              {status === "loading" ? (
                <div className="space-y-0">
                  {Array.from({ length: 2 }, (_, index) => (
                    <div
                      key={index}
                      className="border-b border-[var(--student-border)] px-4 py-4 sm:px-6 md:px-5"
                    >
                      <div className="flex animate-pulse gap-3">
                        <div className="h-11 w-11 rounded-full bg-[var(--student-surface-alt)]" />
                        <div className="min-w-0 flex-1 space-y-3">
                          <div className="h-3.5 w-1/2 rounded-full bg-[var(--student-surface-alt)]" />
                          <div className="h-5 w-4/5 rounded-full bg-[var(--student-surface-alt)]" />
                          <div className="h-20 rounded-xl bg-[var(--student-surface-alt)]" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {status === "error" ? (
                <div className="px-4 py-4 sm:px-6 md:px-5">
                  <button
                    type="button"
                    onClick={() => void loadMore()}
                    className="flex w-full items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    Retry loading bookmarks
                  </button>
                </div>
              ) : null}
              <div ref={loadMoreRef} className="h-8" aria-hidden="true" />
            </main>
          </div>

          <aside className="hidden h-full w-[320px] shrink-0 overflow-y-auto border-l border-[var(--student-border)] px-4 py-4 lg:block xl:w-[360px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="space-y-3">
              <section className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
                <p className="text-[13px] font-extrabold text-[var(--student-text)]">
                  Bookmark rules
                </p>
                <p className="mt-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
                  This page is for post bookmarks only. Saved files and direct resource saves stay in Clipped.
                </p>
                <Link
                  href="/student/clipped"
                className="mt-4 inline-flex h-9 items-center rounded-[10px] bg-slate-950 px-4 text-[12px] font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-slate-950"
                >
                  Open Clipped
                </Link>
              </section>
              <section className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
                  <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
                    Saved posts
                  </h2>
                </div>
                <p className="mt-3 text-[12px] leading-5 text-[var(--student-text-muted)]">
                  Bookmarks mirror the feed cards so opening a post keeps the same reading flow.
                </p>
              </section>
            </div>
          </aside>
        </div>
      </div>

      {postOverlay}
    </div>
  );
}
