"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpFromLine,
  ArrowLeft,
  BarChart3,
  Check,
  ChevronDown,
  Download,
  Eye,
  Flag,
  FileText,
  Heart,
  Image as ImageIcon,
  MessageSquareText,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  SendHorizonal,
  School,
  Sparkles,
  TrendingUp,
  UsersRound,
  RefreshCw,
} from "lucide-react";

import { clientRateLimitedFetch, clampRateLimitedInput } from "@/lib/client-rate-limit";
import { ExpandableDescription } from "./expandable-description";
import { LocalLikeButton } from "./local-like-button";
import { PostBookmarkButton } from "./post-bookmark-button";
import { StudentBackButton } from "./student-back-button";
import { StudentResourceAiToolDialog } from "./student-resource-ai-tool-dialog";
import { StudentResourceReportDialog } from "./student-resource-report-dialog";
import type { StudentPost, StudentPostComment } from "./student-post-data";
import {
  readStudentCommentsSnapshot,
  readStudentPostSnapshot,
  writeStudentCommentsSnapshot,
  writeStudentPostSnapshot,
} from "./student-post-transfer";

type CommentStatus = "sending" | "sent" | "failed";

type OptimisticComment = StudentPostComment & {
  error?: string;
  parentCommentId?: string;
  status: CommentStatus;
};

type SavedCommentPayload = Omit<StudentPostComment, "id"> & {
  id: string;
  parentCommentId?: string;
};

type DisplayReply = StudentPostComment["replies"][number] & {
  error?: string;
  parentCommentId?: string;
  status?: CommentStatus;
};

type DisplayComment = Omit<StudentPostComment, "replies"> & {
  error?: string;
  replies: DisplayReply[];
  status?: CommentStatus;
};

function formatCompactCount(value: number) {
  if (value < 1000) return value.toLocaleString();

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    notation: "compact",
  })
    .format(value)
    .toLowerCase();
}

function createTemporaryComment({
  body,
  parentCommentId,
  post,
}: {
  body: string;
  parentCommentId?: string;
  post: StudentPost;
}): OptimisticComment {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? `temp-${crypto.randomUUID()}`
      : `temp-${Date.now()}`;

  return {
    id,
    authorUserId: null,
    author: "You",
    handle: "",
    avatarImageUrl: post.viewerImageUrl,
    avatarInitials: post.viewerInitials,
    body,
    likes: "0",
    parentCommentId,
    profileHref: "/student/profile",
    replies: [],
    status: "sending",
    time: "Just now",
  };
}

function Avatar({
  imageUrl,
  initials,
  href,
  compact = false,
}: {
  imageUrl?: string | null;
  initials: string;
  href?: string;
  compact?: boolean;
}) {
  const sizeClass = compact ? "h-9 w-9" : "h-11 w-11";
  const avatar = imageUrl ? (
    <Image
      src={imageUrl}
      alt="Contributor profile image"
      width={compact ? 36 : 44}
      height={compact ? 36 : 44}
      className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-[var(--student-app-bg)]`}
      unoptimized
    />
  ) : (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--student-accent)] font-black text-white ring-2 ring-[var(--student-app-bg)] ${
        compact ? "text-[11px]" : "text-[12px]"
      }`}
    >
      {initials}
    </div>
  );

  if (!href) return avatar;

  return (
    <Link href={href} aria-label="Open contributor profile" className="shrink-0">
      {avatar}
    </Link>
  );
}

export function StudentPostPage({
  initialCommentsActive = true,
  initialPost,
  mode = "page",
  onClose,
  postId,
  showRightRail = true,
}: {
  initialCommentsActive?: boolean;
  initialPost?: StudentPost | null;
  mode?: "overlay" | "page";
  onClose?: () => void;
  postId: string;
  showRightRail?: boolean;
}) {
  const [post, setPost] = useState<StudentPost | null>(() =>
    initialPost ?? readStudentPostSnapshot(postId),
  );
  const [status, setStatus] = useState<"loading" | "ready" | "error">(() =>
    post ? "ready" : "loading",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPostDetails() {
      setStatus((current) => (current === "ready" ? current : "loading"));
      setError(null);

      try {
        const response = await clientRateLimitedFetch(
          `/api/student/post/${encodeURIComponent(postId)}`,
          { cache: "no-store" },
          {
            dedupe: true,
            key: `student-post:${postId}`,
            limit: 30,
            minIntervalMs: 150,
            windowMs: 10_000,
          },
        );
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
          post?: StudentPost;
        } | null;

        if (!response.ok || !payload?.post) {
          throw new Error(payload?.error ?? "This post could not be loaded.");
        }

        if (cancelled) return;

        writeStudentPostSnapshot(payload.post);
        setPost(payload.post);
        setStatus("ready");
      } catch (loadError) {
        if (cancelled) return;

        setError(
          loadError instanceof Error
            ? loadError.message
            : "This post could not be loaded.",
        );
        setStatus("error");
      }
    }

    void loadPostDetails();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  if (post) {
    return (
      <StudentPostContent
        initialCommentsActive={initialCommentsActive}
        mode={mode}
        onClose={onClose}
        post={post}
        showRightRail={showRightRail}
      />
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-full bg-[var(--student-app-bg)] px-4 py-6">
        <div className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-rose-50 px-5 py-6 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
          <div className="flex items-center gap-3">
            <StudentBackButton
              label="Go back to feed"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70 text-rose-700 transition hover:bg-white dark:bg-white/10 dark:text-rose-200"
            />
            <div>
              <p className="text-[14px] font-extrabold">Post unavailable</p>
              <p className="mt-1 text-[12px] leading-5">
                {error ?? "This post could not be loaded."}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <StudentPostShellSkeleton />;
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label?: string;
  onClick?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
    >
      <Icon className="h-4 w-4" strokeWidth={2} />
      {label ? <span className="tabular-nums">{label}</span> : null}
    </button>
  );
}

function PostMenu({
  previewHref,
  resourceId,
  title,
}: {
  previewHref: string;
  resourceId: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) {
        setOpen(false);
      }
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

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Post actions"
        onClick={() => setOpen((current) => !current)}
        className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
      >
        <MoreHorizontal className="h-5 w-5" strokeWidth={2.2} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-10 z-40 w-48 rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[var(--student-shadow-lg)]"
        >
          <Link
            href={previewHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
            Preview resource
          </Link>

          <Link
            href={previewHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2.2} />
            Open material
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setAiOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
            Open with AI
          </button>

          <div className="my-1 h-px bg-[var(--student-border)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setReportOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold text-rose-600 transition hover:bg-rose-500/10"
          >
            <Flag className="h-3.5 w-3.5" strokeWidth={2.2} />
            Report resource
          </button>
        </div>
      ) : null}

      <StudentResourceReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        resourceId={resourceId}
        resourceTitle={title}
      />
      <StudentResourceAiToolDialog
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        resourceId={resourceId}
        title={title}
      />
    </div>
  );
}

function FileCard({ post }: { post: StudentPost }) {
  return (
    <Link
      href={post.previewHref}
      className="mt-4 flex min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] p-3 transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-surface-alt)]"
    >
      <div className="relative flex h-12 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500 text-[10px] font-black text-white shadow-sm">
        <span className="absolute right-0 top-0 h-3 w-3 rounded-bl-md rounded-tr-xl bg-red-300" />
        {post.fileType}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-[var(--student-text)]">
          {post.fileName}
        </p>
        <p className="mt-1 text-[12px] font-medium text-[var(--student-text-muted)]">
          {post.fileSize} | {post.pages}
        </p>
      </div>

      <Eye className="h-4 w-4 shrink-0 text-[var(--student-text-muted)]" strokeWidth={2.2} />
    </Link>
  );
}

function mergeOptimisticComments({
  deletedCommentIds,
  optimisticComments,
  savedComments,
}: {
  deletedCommentIds: Set<string>;
  optimisticComments: OptimisticComment[];
  savedComments: StudentPostComment[];
}): DisplayComment[] {
  const savedIds = new Set(
    savedComments.flatMap((comment) => [
      comment.id,
      ...comment.replies.map((reply) => reply.id),
    ]),
  );
  const visibleSavedComments = savedComments
    .filter((comment) => !deletedCommentIds.has(comment.id))
    .map(
      (comment): DisplayComment => ({
        ...comment,
        replies: comment.replies.filter((reply) => !deletedCommentIds.has(reply.id)),
      }),
    );

  const visibleOptimisticComments = optimisticComments.filter(
    (comment) =>
      !deletedCommentIds.has(comment.id) &&
      (comment.status !== "sent" || !savedIds.has(comment.id)),
  );
  const roots = [...visibleSavedComments];

  for (const comment of visibleOptimisticComments) {
    if (comment.parentCommentId) {
      const parent = roots.find((root) => root.id === comment.parentCommentId);
      if (parent) {
        parent.replies = [comment, ...parent.replies];
      }
    } else {
      roots.unshift(comment);
    }
  }

  return roots;
}

function CommentStatusLabel({
  comment,
  onRetry,
}: {
  comment: DisplayComment | DisplayReply;
  onRetry?: (commentId: string) => void;
}) {
  if (!("status" in comment)) return null;

  if (comment.status === "sending") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--student-text-soft)]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--student-accent)]" />
        Sending...
      </span>
    );
  }

  if (comment.status === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-500">
        Failed to send.
        <button
          type="button"
          onClick={() => onRetry?.(comment.id)}
          className="font-extrabold text-rose-500 underline-offset-2 hover:underline"
        >
          Retry
        </button>
      </span>
    );
  }

  return null;
}

function CommentMoreMenu({
  canDelete,
  commentId,
  deleting,
  onDelete,
}: {
  canDelete: boolean;
  commentId: string;
  deleting?: boolean;
  onDelete?: (commentId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }

    if (!open) return;
    document.addEventListener("mousedown", handlePointerDown);

    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  if (!canDelete) return null;

  return (
    <div className="relative ml-auto shrink-0" ref={ref}>
      <button
        type="button"
        aria-label="Comment actions"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
      >
        <MoreHorizontal className="h-4 w-4" strokeWidth={2.2} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-8 z-30 w-36 rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-1.5 shadow-[var(--student-shadow-lg)]"
        >
          <button
            type="button"
            role="menuitem"
            disabled={deleting}
            onClick={() => {
              setOpen(false);
              onDelete?.(commentId);
            }}
            className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-[12px] font-bold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function CommentCard({
  comment,
  deletingCommentIds,
  onDelete,
  onReply,
  onRetry,
  viewerUserId,
}: {
  comment: DisplayComment;
  deletingCommentIds?: Set<string>;
  onDelete?: (commentId: string) => void;
  onReply?: (comment: DisplayComment | DisplayReply) => void;
  onRetry?: (commentId: string) => void;
  viewerUserId: string;
}) {
  return (
    <article className="grid grid-cols-[36px_minmax(0,1fr)] gap-3">
      <div className="flex flex-col items-center">
        <Avatar
          imageUrl={comment.avatarImageUrl}
          initials={comment.avatarInitials}
          href={comment.profileHref}
          compact
        />

        {comment.replies.length > 0 ? (
          <div className="mt-2 h-full w-px bg-[var(--student-border)]" />
        ) : null}
      </div>

      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1.5">
          {comment.profileHref ? (
            <Link
              href={comment.profileHref}
              className="truncate text-[13px] font-bold text-[var(--student-text)] transition hover:text-[var(--student-accent)]"
            >
              {comment.author}
            </Link>
          ) : (
            <p className="truncate text-[13px] font-bold text-[var(--student-text)]">
              {comment.author}
            </p>
          )}
          <span className="text-[12px] text-[var(--student-text-muted)]">{comment.handle}</span>
          <span className="text-[12px] text-[var(--student-text-soft)]">.</span>
          <span className="text-[12px] text-[var(--student-text-muted)]">{comment.time}</span>
          <CommentStatusLabel comment={comment} onRetry={onRetry} />
          <CommentMoreMenu
            canDelete={comment.authorUserId === viewerUserId && !("status" in comment)}
            commentId={comment.id}
            deleting={deletingCommentIds?.has(comment.id)}
            onDelete={onDelete}
          />
        </div>

        <p className="mt-1.5 text-[13px] leading-6 text-[var(--student-text)]">
          {comment.body}
        </p>
        {"status" in comment && comment.status === "failed" && comment.error ? (
          <p className="mt-1 text-[11px] font-medium text-rose-500">
            {comment.error}
          </p>
        ) : null}

        <div className="mt-1.5 flex items-center gap-5">
          <button
            type="button"
            onClick={() => onReply?.(comment)}
            className="text-[12px] font-bold text-[var(--student-text-soft)] transition hover:text-[var(--student-accent)]"
          >
            Reply{comment.replies.length > 0 ? ` ${comment.replies.length}` : ""}
          </button>
          <ActionButton icon={Repeat2} />
          <ActionButton icon={Heart} label={comment.likes} />
        </div>

        {comment.replies.map((reply) => (
          <div
            key={reply.id}
            className="mt-3 grid grid-cols-[36px_minmax(0,1fr)] gap-3"
          >
            <Avatar
              imageUrl={reply.avatarImageUrl}
              initials={reply.avatarInitials}
              href={reply.profileHref}
              compact
            />

            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                {reply.profileHref ? (
                  <Link
                    href={reply.profileHref}
                    className="truncate text-[13px] font-bold text-[var(--student-text)] transition hover:text-[var(--student-accent)]"
                  >
                    {reply.author}
                  </Link>
                ) : (
                  <p className="truncate text-[13px] font-bold text-[var(--student-text)]">
                    {reply.author}
                  </p>
                )}
                <span className="text-[12px] text-[var(--student-text-muted)]">
                  {reply.handle}
                </span>
                <span className="text-[12px] text-[var(--student-text-soft)]">.</span>
                <span className="text-[12px] text-[var(--student-text-muted)]">
                  {reply.time}
                </span>
                <CommentStatusLabel comment={reply} onRetry={onRetry} />
                <CommentMoreMenu
                  canDelete={reply.authorUserId === viewerUserId && !("status" in reply)}
                  commentId={reply.id}
                  deleting={deletingCommentIds?.has(reply.id)}
                  onDelete={onDelete}
                />
              </div>

              <p className="mt-1.5 text-[13px] leading-6 text-[var(--student-text)]">
                {reply.body}
              </p>
              {"status" in reply && reply.status === "failed" && reply.error ? (
                <p className="mt-1 text-[11px] font-medium text-rose-500">
                  {reply.error}
                </p>
              ) : null}

              <div className="mt-1.5 flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => onReply?.(reply)}
                  className="text-[12px] font-bold text-[var(--student-text-soft)] transition hover:text-[var(--student-accent)]"
                >
                  Reply
                </button>
                <ActionButton icon={Repeat2} />
                <ActionButton icon={Heart} label={reply.likes} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

function ReplyComposer({
  draft,
  onCancel,
  onChange,
  onSubmit,
  post,
  replyingTo,
}: {
  draft: string;
  onCancel: () => void;
  onChange: (value: string) => void;
  onSubmit: () => void;
  post: StudentPost;
  replyingTo: DisplayComment | DisplayReply;
}) {
  return (
    <div className="mt-3 grid grid-cols-[36px_minmax(0,1fr)] gap-3 rounded-2xl bg-[var(--student-surface-alt)] px-3 py-3">
      <Avatar imageUrl={post.viewerImageUrl} initials={post.viewerInitials} compact />
      <div className="min-w-0">
        <p className="mb-1 text-[11px] font-semibold text-[var(--student-text-muted)]">
          Replying to <span className="text-[var(--student-accent)]">{replyingTo.handle || replyingTo.author}</span>
        </p>
        <textarea
          autoFocus
          value={draft}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSubmit();
            }
          }}
          rows={2}
          placeholder="Post your reply"
          className="min-h-12 w-full resize-none bg-transparent text-[13px] font-medium leading-6 text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
        />
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-3 py-1.5 text-[12px] font-bold text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface)] hover:text-[var(--student-text)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={onSubmit}
            className="rounded-full bg-[var(--student-accent)] px-4 py-1.5 text-[12px] font-extrabold text-white transition hover:bg-[var(--student-accent-strong)] disabled:bg-[var(--student-border-strong)]"
          >
            Reply
          </button>
        </div>
      </div>
    </div>
  );
}

function PostRightRail({
  commentCount,
  post,
}: {
  commentCount: string;
  post: StudentPost;
}) {
  return (
    <aside className="hidden h-full w-[320px] shrink-0 overflow-y-auto border-l border-[var(--student-border)] px-4 py-4 lg:block xl:w-[360px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="space-y-3">
        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="flex items-center gap-2">
            <MessageSquareText
              className="h-4 w-4 text-[var(--student-accent)]"
              strokeWidth={2.4}
            />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Post activity
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ["Replies", commentCount],
              ["Reactions", post.likes],
              ["Views", post.views],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-[var(--student-surface-alt)] px-2 py-3"
              >
                <p className="truncate text-[15px] font-extrabold text-[var(--student-text)]">
                  {value}
                </p>
                <p className="mt-1 text-[10px] font-semibold uppercase text-[var(--student-text-soft)]">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Resource
            </h2>
          </div>

          <p className="line-clamp-2 text-[12px] font-bold leading-5 text-[var(--student-text)]">
            {post.fileName}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-[var(--student-text-muted)]">
            <span className="rounded-full bg-[var(--student-surface-alt)] px-2 py-1">
              {post.fileSize}
            </span>
            <span className="rounded-full bg-[var(--student-surface-alt)] px-2 py-1">
              {post.pages}
            </span>
            <span className="rounded-full bg-[var(--student-surface-alt)] px-2 py-1">
              {post.fileType}
            </span>
          </div>
          <Link
            href={post.previewHref}
            className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-[var(--student-text)] px-4 text-[12px] font-bold text-[var(--student-app-bg)] transition opacity-100 hover:opacity-90"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
            Preview resource
          </Link>
        </section>

        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Related materials
            </h2>
          </div>

          <div className="space-y-1.5">
            {post.relatedResources.length > 0 ? (
              post.relatedResources.map((resource) => (
                <Link
                  key={resource.id}
                  href={resource.href}
                  className="block rounded-lg px-1.5 py-2 transition hover:bg-[var(--student-surface-alt)]"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-[58px] shrink-0 rounded-md border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-1.5 py-0.5 text-center text-[10px] font-extrabold text-[var(--student-accent)]">
                      {resource.category}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-[12px] font-bold text-[var(--student-text)]">
                      {resource.title}
                    </p>
                  </div>
                  <p className="mt-1 truncate pl-[66px] text-[10.5px] font-medium text-[var(--student-text-muted)]">
                    {resource.badge} / {resource.meta}
                  </p>
                </Link>
              ))
            ) : (
              <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-3 text-[12px] leading-5 text-[var(--student-text-muted)]">
                No related materials are available yet.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="mb-3 flex items-center gap-2">
            <UsersRound className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Contributors
            </h2>
          </div>

          <div className="space-y-3">
            {post.topContributors.length > 0 ? (
              post.topContributors.map((contributor) => (
                <Link
                  key={contributor.id}
                  href={contributor.href}
                  className="flex items-center gap-2.5 rounded-lg transition hover:bg-[var(--student-surface-alt)]"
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
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-[10px] font-black text-white ring-1 ring-[var(--student-border)]">
                      {contributor.initials}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold text-[var(--student-text)]">
                      {contributor.name}
                    </span>
                    <span className="block truncate text-[10.5px] text-[var(--student-text-muted)]">
                      {contributor.meta}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full border border-[var(--student-accent)] px-3 py-1 text-[11px] font-bold text-[var(--student-accent)]">
                    View
                  </span>
                </Link>
              ))
            ) : (
              <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-3 text-[12px] leading-5 text-[var(--student-text-muted)]">
                Contributor suggestions will appear as more uploads are added.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <h2 className="text-[13px] font-extrabold text-[var(--student-text)]">
              Context
            </h2>
          </div>
          <div className="mt-3 space-y-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
            <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-2">
              {post.courseTitle}
            </p>
            <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-2">
              {post.universityName}
            </p>
            <p className="rounded-lg bg-[var(--student-surface-alt)] px-3 py-2">
              Posted {post.postedAt} / {post.badge}
            </p>
          </div>
        </section>
      </div>
    </aside>
  );
}

function StudentPostShellSkeleton() {
  return (
    <div className="min-h-full w-full bg-[var(--student-app-bg)] pb-[5.5rem] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="mx-auto min-h-[100dvh] w-full max-w-[640px] bg-[var(--student-surface)] md:h-full md:max-w-[1180px] md:border-x md:border-[var(--student-border)]">
        <header className="sticky top-0 z-30 border-b border-[var(--student-border)] bg-[var(--student-shell)] backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between px-3 sm:px-4">
            <StudentBackButton
              label="Go back"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
            />
            <div className="h-4 w-16 rounded-full bg-[var(--student-surface-alt)]" />
            <div className="h-9 w-9 rounded-full bg-[var(--student-surface-alt)]" />
          </div>
        </header>

        <div className="animate-pulse px-4 py-5 sm:px-5">
          <div className="flex gap-3">
            <div className="h-11 w-11 rounded-full bg-[var(--student-surface-alt)]" />
            <div className="min-w-0 flex-1">
              <div className="h-4 w-40 rounded-full bg-[var(--student-surface-alt)]" />
              <div className="mt-2 h-3 w-56 rounded-full bg-[var(--student-surface-alt)]" />
            </div>
          </div>
          <div className="mt-5 h-6 w-5/6 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="mt-3 h-4 w-full rounded-full bg-[var(--student-surface-alt)]" />
          <div className="mt-2 h-4 w-2/3 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="mt-4 h-20 rounded-2xl bg-[var(--student-surface-alt)]" />
        </div>
      </div>
    </div>
  );
}

function CommentSkeletonList() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="grid animate-pulse grid-cols-[36px_minmax(0,1fr)] gap-3">
          <div className="h-9 w-9 rounded-full bg-[var(--student-surface-alt)]" />
          <div className="min-w-0">
            <div className="h-3.5 w-36 rounded-full bg-[var(--student-surface-alt)]" />
            <div className="mt-2 h-3 w-full rounded-full bg-[var(--student-surface-alt)]" />
            <div className="mt-2 h-3 w-3/5 rounded-full bg-[var(--student-surface-alt)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function StudentPostContent({
  initialCommentsActive,
  mode,
  onClose,
  post,
  showRightRail,
}: {
  initialCommentsActive: boolean;
  mode: "overlay" | "page";
  onClose?: () => void;
  post: StudentPost;
  showRightRail: boolean;
}) {
  const [draftComment, setDraftComment] = useState("");
  const [composerError, setComposerError] = useState<string | null>(null);
  const [deletedCommentIds, setDeletedCommentIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [deletingCommentIds, setDeletingCommentIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [optimisticComments, setOptimisticComments] = useState<OptimisticComment[]>([]);
  const [replyDraft, setReplyDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<DisplayComment | DisplayReply | null>(
    null,
  );
  const submitLockRef = useRef(false);
  const [loadedComments, setLoadedComments] = useState<StudentPostComment[] | null>(
    () => readStudentCommentsSnapshot(post.id),
  );
  const [commentsActive, setCommentsActive] = useState(initialCommentsActive);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const commentsSectionRef = useRef<HTMLElement | null>(null);
  const commentsLoading = commentsActive && loadedComments === null;
  const commentsList = useMemo(
    () => {
      const savedComments = loadedComments ?? [];
      return mergeOptimisticComments({
        deletedCommentIds,
        optimisticComments,
        savedComments,
      });
    },
    [
      deletedCommentIds,
      loadedComments,
      optimisticComments,
    ],
  );
  const liveCommentCount = commentsList.reduce(
    (count, comment) => count + 1 + comment.replies.length,
    0,
  );
  const commentCount = Math.max(post.commentCount, liveCommentCount);
  const commentCountLabel = formatCompactCount(commentCount);
  const activeReplyParentId = replyingTo
    ? "parentCommentId" in replyingTo && replyingTo.parentCommentId
      ? replyingTo.parentCommentId
      : replyingTo.id
    : null;

  function activateComments({ scroll = false }: { scroll?: boolean } = {}) {
    setCommentsActive(true);

    if (scroll) {
      window.requestAnimationFrame(() => {
        commentsSectionRef.current?.scrollIntoView({
          block: "start",
          behavior: "smooth",
        });
      });
    }
  }

  function reloadComments() {
    setCommentsActive(true);
    setCommentsError(null);
    setLoadedComments(null);
  }

  useEffect(() => {
    if (!commentsActive) return;
    if (loadedComments !== null) return;

    let cancelled = false;

    async function loadComments() {
      setCommentsError(null);

      try {
        const params = new URLSearchParams({ resourceId: post.id });
        const response = await clientRateLimitedFetch(
          `/api/student/comments?${params.toString()}`,
          {
            cache: "no-store",
          },
          {
            dedupe: true,
            key: `student-comments:${post.id}`,
            limit: 80,
            minIntervalMs: 0,
            windowMs: 10_000,
          },
        );
        const payload = (await response.json().catch(() => null)) as {
          comments?: StudentPostComment[];
          error?: string;
        } | null;

        if (!response.ok || !payload?.comments) {
          throw new Error(payload?.error ?? "Could not load comments.");
        }

        if (!cancelled) {
          writeStudentCommentsSnapshot(post.id, payload.comments);
          setLoadedComments(payload.comments);
        }
      } catch (error) {
        if (!cancelled) {
          setCommentsError(
            error instanceof Error ? error.message : "Could not load comments.",
          );
          setLoadedComments([]);
        }
      }
    }

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsActive, loadedComments, post.id]);

  async function sendOptimisticComment({
    body,
    commentId,
    parentCommentId,
  }: {
    body: string;
    commentId: string;
    parentCommentId?: string;
  }) {
    setOptimisticComments((comments) =>
      comments.map((comment) =>
        comment.id === commentId
          ? { ...comment, error: undefined, status: "sending" }
          : comment,
      ),
    );

    try {
      const response = await clientRateLimitedFetch("/api/student/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          body,
          parentCommentId,
          resourceId: post.id,
        }),
      }, {
        key: `student-comment-create:${post.id}`,
        limit: 6,
        minIntervalMs: 800,
        windowMs: 30_000,
      });
      const payload = (await response.json().catch(() => null)) as {
        comment?: SavedCommentPayload;
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not post this comment.");
      }

      if (!payload?.comment) {
        throw new Error("The saved comment could not be read.");
      }

      const savedComment = payload.comment;
      setOptimisticComments((comments) =>
        comments.map((comment) =>
          comment.id === commentId
            ? { ...savedComment, status: "sent" as const }
            : comment,
        ),
      );
    } catch (error) {
      setOptimisticComments((comments) =>
        comments.map((comment) =>
          comment.id === commentId
            ? {
                ...comment,
                error:
                  error instanceof Error
                    ? error.message
                    : "Could not post this comment.",
                status: "failed",
              }
            : comment,
        ),
      );
    }
  }

  function submitComment() {
    if (submitLockRef.current) return;

    const body = draftComment.trim();

    if (!body) {
      setComposerError("Write a comment before sending.");
      return;
    }

    submitLockRef.current = true;
    window.setTimeout(() => {
      submitLockRef.current = false;
    }, 0);

    setComposerError(null);
    activateComments();
    const temporaryComment = createTemporaryComment({ body, post });
    setOptimisticComments((comments) => [temporaryComment, ...comments]);
    setDraftComment("");
    void sendOptimisticComment({ body, commentId: temporaryComment.id });
  }

  function retryComment(commentId: string) {
    const comment = optimisticComments.find((item) => item.id === commentId);

    if (!comment || comment.status === "sending") return;

    void sendOptimisticComment({
      body: comment.body,
      commentId: comment.id,
      parentCommentId: comment.parentCommentId,
    });
  }

  function submitReply() {
    const body = replyDraft.trim();

    if (!body || !replyingTo) return;

    const parentCommentId = "parentCommentId" in replyingTo && replyingTo.parentCommentId
      ? replyingTo.parentCommentId
      : replyingTo.id;
    const temporaryComment = createTemporaryComment({
      body,
      parentCommentId,
      post,
    });

    activateComments();
    setOptimisticComments((comments) => [temporaryComment, ...comments]);
    setReplyDraft("");
    setReplyingTo(null);
    void sendOptimisticComment({
      body,
      commentId: temporaryComment.id,
      parentCommentId,
    });
  }

  async function deleteComment(commentId: string) {
    if (deletingCommentIds.has(commentId)) return;

    setDeletingCommentIds((current) => new Set(current).add(commentId));

    try {
      const response = await clientRateLimitedFetch("/api/student/comments", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          commentId,
          resourceId: post.id,
        }),
      }, {
        key: `student-comment-delete:${post.id}`,
        limit: 10,
        minIntervalMs: 400,
        windowMs: 30_000,
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not delete this comment.");
      }

      setDeletedCommentIds((current) => new Set(current).add(commentId));
    } catch (error) {
      setComposerError(
        error instanceof Error ? error.message : "Could not delete this comment.",
      );
    } finally {
      setDeletingCommentIds((current) => {
        const next = new Set(current);
        next.delete(commentId);
        return next;
      });
    }
  }

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("student-mobile-nav-visibility", {
        detail: { hidden: true },
      }),
    );

    return () => {
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", {
          detail: { hidden: false },
        }),
      );
    };
  }, []);

  return (
    <div className="min-h-full w-full max-w-full overflow-x-hidden bg-[var(--student-app-bg)] pb-[5.5rem] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="w-full max-w-full overflow-x-hidden md:flex md:min-h-0 md:flex-1 md:overflow-hidden">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[640px] min-w-0 overflow-x-hidden md:h-full md:min-h-0 md:max-w-[1180px] xl:max-w-[1280px]">
          <div className="grid min-h-[100dvh] min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-x-hidden bg-[var(--student-surface)] md:h-full md:min-h-0 md:border-x md:border-[var(--student-border)]">
          <header className="sticky top-0 z-30 bg-[var(--student-shell)] backdrop-blur-xl md:border-b md:border-[var(--student-border)]">
            <div className="flex h-16 items-center justify-between px-3 sm:px-4">
              {mode === "overlay" && onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close post"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={2.4} />
                </button>
              ) : (
                <StudentBackButton
                  label="Go back"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                />
              )}

              <div className="min-w-0 text-center">
                <h1 className="text-[16px] font-extrabold text-[var(--student-text)]">
                  Post
                </h1>
                <p className="hidden text-[11px] font-medium text-[var(--student-text-soft)] sm:block">
                  {commentCountLabel} comments
                </p>
              </div>

              <PostMenu
                previewHref={post.previewHref}
                resourceId={post.id}
                title={post.title}
              />
            </div>
          </header>

          <main className="min-h-0 min-w-0 overflow-x-hidden md:overflow-y-auto md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden">
            <article className="min-w-0 overflow-hidden border-b border-[var(--student-border)] px-4 py-5 sm:px-5">
              <div className="flex gap-3">
                <Avatar
                  imageUrl={post.authorImageUrl}
                  initials={post.avatarInitials}
                  href={post.authorProfileHref}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Link
                      href={post.authorProfileHref}
                      className="truncate text-[14px] font-extrabold text-[var(--student-text)] transition hover:text-[var(--student-accent)]"
                    >
                      {post.author}
                    </Link>

                    {post.authorVerified ? (
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white"
                        title="Verified student"
                      >
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    ) : null}

                    <span className="truncate text-[12px] text-[var(--student-text-muted)]">
                      {post.handle}
                    </span>
                    <span className="text-[var(--student-text-soft)]">.</span>
                    <span className="shrink-0 text-[12px] text-[var(--student-text-muted)]">
                      {post.postedAt}
                    </span>
                  </div>

                  <p className="mt-1 flex items-start gap-1.5 text-[12px] font-semibold leading-5 text-[var(--student-text-muted)]">
                    <School className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--student-text-soft)]" />
                    <span>{post.universityName}</span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--student-accent)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <h2 className="mt-4 text-[21px] font-extrabold leading-tight tracking-tight text-[var(--student-text)] sm:text-[22px]">
                {post.title}
              </h2>

              <ExpandableDescription
                text={post.description}
                threshold={140}
                collapsedLines={2}
                className="mt-2 text-[15px] leading-7 text-[var(--student-text-muted)]"
              />

              <FileCard post={post} />

              <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-[13px] font-medium text-[var(--student-text-muted)]">
                <span className="rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[11px] font-bold uppercase text-[var(--student-accent)]">
                  {post.badge}
                </span>
                <span>{post.timestamp}</span>
                <span>|</span>
                <span>{post.views} Views</span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-1 gap-y-1 border-y border-[var(--student-border)] py-2">
                <ActionButton
                  icon={MessageCircle}
                  label={commentCountLabel}
                  onClick={() => activateComments({ scroll: true })}
                />
                <ActionButton icon={Repeat2} label={post.reposts} />
                <LocalLikeButton
                  initialLabel={post.likes}
                  initialLiked={Boolean(post.viewerLiked)}
                  resourceId={post.id}
                  viewerUserId={post.viewerUserId}
                  className="group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                />
                <ActionButton icon={BarChart3} label={post.views} />
                <PostBookmarkButton
                  initialBookmarked={Boolean(post.viewerBookmarked)}
                  resourceId={post.id}
                  className="group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] disabled:opacity-70"
                />
                <ActionButton icon={ArrowUpFromLine} />
              </div>
            </article>

            <section
              ref={commentsSectionRef}
              className="border-b border-[var(--student-border)] px-4 py-4 sm:px-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-extrabold text-[var(--student-text)]">
                  Comments
                </h2>

                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--student-text-muted)] transition hover:text-[var(--student-text)]"
                >
                  Most relevant
                  <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              </div>

              {!commentsActive ? (
                <div className="mt-4 rounded-2xl border border-dashed border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-6 text-center">
                  <MessageCircle
                    className="mx-auto h-5 w-5 text-[var(--student-text-soft)]"
                    strokeWidth={2.2}
                  />
                  <p className="mt-2 text-[13px] font-bold text-[var(--student-text)]">
                    Comments are paused
                  </p>
                  <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
                    Open comments when you are ready to read or reply.
                  </p>
                  <button
                    type="button"
                    onClick={() => activateComments()}
                    className="mt-4 inline-flex h-9 items-center justify-center rounded-full bg-[var(--student-accent)] px-4 text-[12px] font-black text-white transition hover:bg-[var(--student-accent-strong)]"
                  >
                    View comments
                  </button>
                </div>
              ) : null}

              {commentsActive && commentsError ? (
                <div className="mt-3 rounded-xl bg-rose-50 px-3.5 py-3 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                  <p className="text-[12px] font-semibold">{commentsError}</p>
                  <button
                    type="button"
                    onClick={reloadComments}
                    className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-black text-rose-600 transition hover:bg-rose-100 dark:bg-white/10 dark:text-rose-200 dark:hover:bg-white/15"
                  >
                    <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.4} />
                    Reload comments
                  </button>
                </div>
              ) : null}

              {commentsActive ? (
              <div className="mt-4 divide-y divide-[var(--student-border)]">
                {commentsLoading && commentsList.length === 0 ? (
                  <CommentSkeletonList />
                ) : commentsList.length > 0 ? (
                  commentsList.map((comment, index) => (
                    <div
                      key={comment.id}
                      className={index === 0 ? "pb-3" : "py-3"}
                    >
                      <CommentCard
                        comment={comment}
                        deletingCommentIds={deletingCommentIds}
                        onDelete={deleteComment}
                        onReply={(target) => {
                          setReplyingTo(target);
                          setReplyDraft("");
                        }}
                        onRetry={retryComment}
                        viewerUserId={post.viewerUserId}
                      />
                      {activeReplyParentId === comment.id && replyingTo ? (
                        <ReplyComposer
                          draft={replyDraft}
                          onCancel={() => {
                            setReplyingTo(null);
                            setReplyDraft("");
                          }}
                          onChange={(value) =>
                            setReplyDraft(clampRateLimitedInput(value, 2000))
                          }
                          onSubmit={submitReply}
                          post={post}
                          replyingTo={replyingTo}
                        />
                      ) : null}
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-6 text-center">
                    <MessageCircle
                      className="mx-auto h-5 w-5 text-[var(--student-text-soft)]"
                      strokeWidth={2.2}
                    />
                    <p className="mt-2 text-[13px] font-bold text-[var(--student-text)]">
                      No comments yet
                    </p>
                    <p className="mt-1 text-[12px] leading-5 text-[var(--student-text-muted)]">
                      Start the discussion after reviewing the material.
                    </p>
                  </div>
                )}
              </div>
              ) : null}
            </section>
          </main>

          <div className="fixed inset-x-0 bottom-0 z-40 w-full max-w-full border-t border-[var(--student-border)] bg-[var(--student-shell)] px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-xl sm:px-5 md:sticky md:inset-auto md:z-30">
            <div className="flex items-center gap-3">
              <Avatar
                imageUrl={post.viewerImageUrl}
                initials={post.viewerInitials}
                compact
              />

              <div className="flex min-w-0 flex-1 items-end rounded-[22px] bg-[var(--student-surface-alt)] px-4 py-[9.5px]">
                <textarea
                  value={draftComment}
                  onChange={(event) =>
                    setDraftComment(
                      clampRateLimitedInput(event.target.value, 2000),
                    )
                  }
                  placeholder="Add a comment..."
                  rows={1}
                  onFocus={() => activateComments()}
                  className="max-h-28 min-h-8 min-w-0 flex-1 resize-none bg-transparent py-1 text-[13px] font-medium leading-6 text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void submitComment();
                    }
                  }}
                />

                <button
                  type="button"
                  aria-label="Attach image"
                  className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface)] hover:text-[var(--student-text)] sm:ml-2"
                >
                  <ImageIcon className="h-4 w-4" strokeWidth={2.2} />
                </button>

                <button
                  type="button"
                  aria-label="Send comment"
                  onClick={() => void submitComment()}
                  disabled={!draftComment.trim()}
                  className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white transition hover:bg-[var(--student-accent-strong)] disabled:bg-[var(--student-border-strong)] disabled:text-white"
                >
                  <SendHorizonal className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
            </div>
            {composerError ? (
              <p className="mt-1 pl-12 text-[11px] font-medium text-rose-500">
                {composerError}
              </p>
            ) : null}
          </div>
        </div>

        {showRightRail ? (
          <PostRightRail commentCount={commentCountLabel} post={post} />
        ) : null}
      </div>
    </div>
    </div>
  );
}
