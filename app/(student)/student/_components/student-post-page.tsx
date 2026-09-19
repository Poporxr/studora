"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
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
  X,
} from "lucide-react";

import { clientRateLimitedFetch, clampRateLimitedInput } from "@/lib/client-rate-limit";
import { ExpandableDescription } from "./expandable-description";
import { LocalLikeButton } from "./local-like-button";
import { PostBookmarkButton } from "./post-bookmark-button";
import { StudentBackButton } from "./student-back-button";
import { StudentResourceAiToolDialog } from "./student-resource-ai-tool-dialog";
import { StudentResourceReportDialog } from "./student-resource-report-dialog";
import { StudentDocumentThumbnail } from "./student-document-thumbnail";
import type { StudentPost, StudentPostComment } from "./student-post-data";
import {
  readStudentCommentsSnapshot,
  readStudentPostSnapshot,
  writeStudentCommentsSnapshot,
  writeStudentPostSnapshot,
} from "./student-post-transfer";

const StudentDocViewerClient = dynamic(
  () =>
    import("./student-doc-viewer-client").then(
      (mod) => mod.StudentDocViewerClient,
    ),
  {
    loading: () => (
      <div className="flex h-full min-h-[280px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[2.5px] border-slate-200 border-t-slate-950 dark:border-white/10 dark:border-t-white" />
      </div>
    ),
    ssr: false,
  },
);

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
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1, notation: "compact" })
    .format(value)
    .toLowerCase();
}

function createTemporaryComment({ body, parentCommentId, post }: {
  body: string;
  parentCommentId?: string;
  post: StudentPost;
}): OptimisticComment {
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `temp-${crypto.randomUUID()}`
    : `temp-${Date.now()}`;
  return {
    id, authorUserId: null, author: "You", handle: "",
    avatarImageUrl: post.viewerImageUrl, avatarInitials: post.viewerInitials,
    body, likes: "0", parentCommentId, profileHref: "/student/profile",
    replies: [], status: "sending", time: "Just now",
  };
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({
  imageUrl, initials, href, compact = false,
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
      className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-[#f5f5f5] dark:ring-[#0d0d0d]`}
      unoptimized
    />
  ) : (
    <div className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-950 font-black text-white ring-2 ring-[#f5f5f5] dark:bg-white dark:text-slate-950 dark:ring-[#0d0d0d] ${compact ? "text-[11px]" : "text-[12px]"}`}>
      {initials}
    </div>
  );
  if (!href) return avatar;
  return <Link href={href} aria-label="Open contributor profile" className="shrink-0">{avatar}</Link>;
}

// ── Post page entry ───────────────────────────────────────────────────────────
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
  mode?: "overlay" | "page" | "comments";
  onClose?: () => void;
  postId: string;
  showRightRail?: boolean;
}) {
  const [post, setPost] = useState<StudentPost | null>(
    () => initialPost ?? readStudentPostSnapshot(postId),
  );
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    () => (post ? "ready" : "loading"),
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
          { dedupe: true, key: `student-post:${postId}`, limit: 30, minIntervalMs: 150, windowMs: 10_000 },
        );
        const payload = (await response.json().catch(() => null)) as { error?: string; post?: StudentPost } | null;
        if (!response.ok || !payload?.post) throw new Error(payload?.error ?? "This post could not be loaded.");
        if (cancelled) return;
        writeStudentPostSnapshot(payload.post);
        setPost(payload.post);
        setStatus("ready");
      } catch (loadError) {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : "This post could not be loaded.");
        setStatus("error");
      }
    }
    void loadPostDetails();
    return () => { cancelled = true; };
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
      <div className="min-h-full bg-[#f5f5f5] px-4 py-6 dark:bg-[#0d0d0d]">
        <div className="mx-auto max-w-md rounded-[16px] border border-red-200/80 bg-white px-5 py-6 shadow-[0_2px_8px_rgba(15,23,42,0.06)] dark:border-red-500/20 dark:bg-[#111]">
          <div className="flex items-center gap-3">
            <StudentBackButton
              label="Go back to feed"
              className="flex h-9 w-9 items-center justify-center rounded-full text-red-400 transition hover:bg-red-50 dark:hover:bg-red-500/10"
            />
            <div>
              <p className="text-[13.5px] font-black text-slate-900 dark:text-white">Post unavailable</p>
              <p className="mt-1 text-[12px] leading-5 text-red-500 dark:text-red-400">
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

// ── Action button ─────────────────────────────────────────────────────────────
function ActionButton({
  icon: Icon, label, onClick,
}: {
  icon: LucideIcon;
  label?: string;
  onClick?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
    >
      <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
      {label ? <span className="tabular-nums">{label}</span> : null}
    </button>
  );
}

// ── Post menu ─────────────────────────────────────────────────────────────────
function PostMenu({ post }: { post: StudentPost }) {
  const [open, setOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const isResource = post.kind === "RESOURCE";

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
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
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
      >
        <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={2} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-10 z-40 w-48 overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-white/[0.06] dark:bg-[#1a1a1a] dark:shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
        >
          {isResource ? (
            <>
              {[
                { href: post.previewHref, icon: Eye, label: "Preview resource" },
                { href: post.previewHref, icon: Download, label: "Open material" },
              ].map(({ href, icon: Icon, label: itemLabel }) => (
                <Link
                  key={itemLabel}
                  href={href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-[9px] px-2.5 py-2 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
                  {itemLabel}
                </Link>
              ))}
              <button
                type="button"
                role="menuitem"
                onClick={() => { setOpen(false); setAiOpen(true); }}
                className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.06]"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
                Open with Sage
              </button>
              <div className="my-0.5 h-px bg-slate-100 dark:bg-white/[0.05]" />
            </>
          ) : null}
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); setReportOpen(true); }}
            className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12px] font-semibold text-red-400 transition hover:bg-red-50 dark:hover:bg-red-500/10"
          >
            <Flag className="h-3.5 w-3.5" strokeWidth={2.2} />
            Report post
          </button>
        </div>
      ) : null}

      <StudentResourceReportDialog open={reportOpen} onClose={() => setReportOpen(false)} resourceId={post.id} resourceTitle={post.title} />
      {isResource ? (
        <StudentResourceAiToolDialog open={aiOpen} onClose={() => setAiOpen(false)} resourceId={post.id} title={post.title} />
      ) : null}
    </div>
  );
}

// ── File card ─────────────────────────────────────────────────────────────────
function FileCard({ post }: { post: StudentPost }) {
  return (
    <Link
      href={post.previewHref}
      className="mt-4 flex min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-[14px] border border-slate-200/80 bg-white p-3 transition hover:border-slate-300 hover:shadow-[0_2px_8px_rgba(15,23,42,0.08)] dark:border-white/[0.06] dark:bg-white/[0.04] dark:hover:border-white/[0.12]"
    >
      <div className="relative flex h-11 w-9 shrink-0 items-center justify-center rounded-[10px] bg-red-500 text-[9px] font-black text-white shadow-sm">
        <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-bl-md rounded-tr-[10px] bg-red-300" />
        {post.fileType}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-bold text-slate-900 dark:text-slate-100">{post.fileName}</p>
        <p className="mt-0.5 text-[11.5px] font-medium text-slate-400 dark:text-slate-600">
          {post.fileSize} · {post.pages}
        </p>
      </div>
      <Eye className="h-[15px] w-[15px] shrink-0 text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
    </Link>
  );
}

// ── Comment merging ───────────────────────────────────────────────────────────
const untitledPostTitle = "Untitled post";

function TextPostBody({ post }: { post: StudentPost }) {
  const hasVisibleTitle = post.title && post.title !== untitledPostTitle;

  return (
    <>
      {hasVisibleTitle ? (
        <h2 className="mt-3.5 text-[20px] font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[22px]">
          {post.title}
        </h2>
      ) : null}
      {post.description ? (
        <ExpandableDescription
          text={post.description}
          threshold={220}
          collapsedLines={2}
          className={`${hasVisibleTitle ? "mt-2" : "mt-3.5"} text-[15px] leading-7 text-slate-700 dark:text-slate-300`}
        />
      ) : null}
      {post.mediaUrl ? (
        <div className="mt-4 overflow-hidden rounded-[16px] border border-slate-200/80 bg-slate-100 dark:border-white/[0.06] dark:bg-white/[0.04]">
          <Image
            src={post.mediaUrl}
            alt={post.title || "Post media"}
            width={860}
            height={520}
            className="max-h-[520px] w-full object-cover"
            unoptimized
          />
        </div>
      ) : null}
    </>
  );
}
void FileCard;

function PollPostBody({ post }: { post: StudentPost }) {
  const [options, setOptions] = useState(post.pollOptions);
  const [viewerOptionId, setViewerOptionId] = useState(post.viewerPollVoteOptionId);
  const totalVotes = options.reduce((sum, option) => sum + option.voteCount, 0);
  const showResults = Boolean(viewerOptionId);

  async function vote(optionId: string) {
    const previousOptions = options;
    const previousViewerOptionId = viewerOptionId;
    setViewerOptionId(optionId);
    setOptions((current) =>
      current.map((option) => {
        if (option.id === optionId) {
          return { ...option, voteCount: option.voteCount + (previousViewerOptionId === optionId ? 0 : 1) };
        }
        if (option.id === previousViewerOptionId) {
          return { ...option, voteCount: Math.max(0, option.voteCount - 1) };
        }
        return option;
      }),
    );

    try {
      const response = await clientRateLimitedFetch(
        "/api/student/feed/actions/poll-vote",
        {
          body: JSON.stringify({ optionId, resourceId: post.id }),
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          method: "POST",
        },
        { dedupe: false, key: `student-post-poll:${post.id}`, limit: 30, minIntervalMs: 150, windowMs: 60_000 },
      );
      const payload = (await response.json().catch(() => null)) as {
        options?: StudentPost["pollOptions"];
        viewerPollVoteOptionId?: string;
      } | null;
      if (!response.ok || !payload?.options) throw new Error("Poll vote failed.");
      setOptions(payload.options);
      setViewerOptionId(payload.viewerPollVoteOptionId ?? optionId);
    } catch {
      setOptions(previousOptions);
      setViewerOptionId(previousViewerOptionId);
    }
  }

  return (
    <div className="mt-3.5">
      <h2 className="text-[20px] font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[22px]">
        {post.title}
      </h2>
      {post.description ? (
        <p className="mt-2 text-[14px] leading-7 text-slate-500 dark:text-slate-500">
          {post.description}
        </p>
      ) : null}
      <div className="mt-4 space-y-2">
        {options.map((option) => {
          const percent = totalVotes > 0 ? Math.round((option.voteCount / totalVotes) * 100) : 0;
          const mine = viewerOptionId === option.id;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => void vote(option.id)}
              className={`relative w-full overflow-hidden rounded-[14px] border px-4 py-3 text-left transition ${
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
                <span className="text-[13.5px] font-bold text-slate-800 dark:text-slate-200">
                  {option.text}
                </span>
                {showResults ? (
                  <span className="text-[12.5px] font-black text-slate-500 dark:text-slate-400">
                    {percent}%
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[12px] font-semibold text-slate-400 dark:text-slate-600">
        {totalVotes} {totalVotes === 1 ? "vote" : "votes"} {showResults ? "- You voted" : "- Tap to vote"}
      </p>
    </div>
  );
}

function QuizPostBody({ post }: { post: StudentPost }) {
  const [answer, setAnswer] = useState(post.viewerQuizAnswer);

  async function answerQuiz(optionId: string) {
    if (answer) return;

    try {
      const response = await clientRateLimitedFetch(
        "/api/student/feed/actions/quiz-answer",
        {
          body: JSON.stringify({ optionId, resourceId: post.id }),
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          method: "POST",
        },
        { dedupe: false, key: `student-post-quiz:${post.id}`, limit: 30, minIntervalMs: 150, windowMs: 60_000 },
      );
      const payload = (await response.json().catch(() => null)) as StudentPost["viewerQuizAnswer"] | null;
      if (!response.ok || !payload) throw new Error("Quiz answer failed.");
      setAnswer(payload);
    } catch {
      // Keep the quiz answerable if the request fails.
    }
  }

  return (
    <div className="mt-3.5">
      <h2 className="text-[20px] font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[22px]">
        {post.title}
      </h2>
      {post.description ? (
        <p className="mt-2 text-[14px] leading-7 text-slate-500 dark:text-slate-500">
          {post.description}
        </p>
      ) : null}
      <div className="mt-4 space-y-2">
        {post.quizOptions.map((option) => {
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
              onClick={() => void answerQuiz(option.id)}
              disabled={answered}
              className={`flex w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition ${stateClass}`}
            >
              <span className="text-[13.5px] font-bold">{option.text}</span>
              {correct ? <Check className="h-4 w-4 shrink-0" strokeWidth={2.6} /> : null}
              {mine && !correct ? <X className="h-4 w-4 shrink-0" strokeWidth={2.6} /> : null}
            </button>
          );
        })}
      </div>
      <p className={`mt-2 text-[12px] font-bold ${answer ? answer.isCorrect ? "text-emerald-600 dark:text-emerald-300" : "text-red-500 dark:text-red-300" : "text-slate-400 dark:text-slate-600"}`}>
        {answer ? answer.isCorrect ? "Correct." : "Not quite. The right answer is highlighted." : "Tap an option to answer"}
      </p>
    </div>
  );
}

function DocumentPreviewOverlay({
  onClose,
  post,
}: {
  onClose: () => void;
  post: StudentPost;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const fileType = (post.fileType || "pdf").replace(/^\./, "").toLowerCase();
  const viewerDocument = post.mediaUrl
    ? {
        fileName: post.fileName || post.title,
        fileType,
        uri: post.mediaUrl,
      }
    : null;

  return (
    <div className="fixed inset-0 z-[160] flex h-dvh flex-col bg-[#f5f5f5] dark:bg-[#0d0d0d] md:bg-black/45 md:p-6 md:backdrop-blur-sm">
      <div className="flex min-h-0 w-full flex-1 flex-col bg-[#f5f5f5] dark:bg-[#0d0d0d] md:mx-auto md:max-w-[980px] md:overflow-hidden md:rounded-[22px] md:border md:border-slate-200/80 md:bg-white md:shadow-[0_18px_60px_rgba(15,23,42,0.22)] dark:md:border-white/[0.08] dark:md:bg-[#111]">
        <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-slate-200/80 px-4 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
          <div className="min-w-0 flex-1 px-3 text-center">
            <p className="truncate text-[13px] font-black text-slate-900 dark:text-white">
              {post.fileName || post.title}
            </p>
            <p className="truncate text-[11px] font-semibold text-slate-400 dark:text-slate-600">
              {post.fileSize} {post.pages ? `- ${post.pages}` : ""}
            </p>
          </div>
          {post.mediaUrl ? (
            <Link
              href={post.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open document in new tab"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-300"
            >
              <Eye className="h-4 w-4" strokeWidth={2.2} />
            </Link>
          ) : (
            <span className="h-9 w-9" />
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-hidden bg-white dark:bg-[#101010]">
          {viewerDocument ? (
            <StudentDocViewerClient document={viewerDocument} />
          ) : (
            <div className="flex h-full min-h-[320px] items-center justify-center px-6 text-center">
              <div>
                <p className="text-[13px] font-black text-slate-900 dark:text-white">
                  File not available
                </p>
                <p className="mt-1.5 max-w-sm text-[12px] font-semibold leading-5 text-slate-500 dark:text-slate-500">
                  This post does not have a viewable file URL yet.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResourcePostBody({ post }: { post: StudentPost }) {
  const [viewerOpen, setViewerOpen] = useState(false);

  return (
    <>
      <h2 className="mt-3.5 text-[20px] font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[22px]">
        {post.title}
      </h2>

      <ExpandableDescription
        text={post.description}
        threshold={140}
        collapsedLines={2}
        className="mt-2 text-[14px] leading-7 text-slate-500 dark:text-slate-500"
      />

      <div className="mt-4">
        <StudentDocumentThumbnail
          fileSize={post.fileSize}
          fileType={post.fileType}
          fileUrl={post.mediaUrl}
          pages={post.pages}
          previewHeight={180}
          thumbnailUrl={post.thumbnailUrl}
          title={post.fileName || post.title}
          variant="feed"
        />
        <button
          type="button"
          onClick={() => setViewerOpen(true)}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-[16px] border border-slate-200/80 bg-white py-3 text-[13.5px] font-bold text-slate-900 transition hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.06]"
        >
          <FileText className="h-4 w-4" strokeWidth={2.2} />
          View document
        </button>
      </div>

      {viewerOpen ? (
        <DocumentPreviewOverlay
          onClose={() => setViewerOpen(false)}
          post={post}
        />
      ) : null}
    </>
  );
}

function PostPrimaryBody({ post }: { post: StudentPost }) {
  if (post.kind === "POLL") return <PollPostBody post={post} />;
  if (post.kind === "QUIZ") return <QuizPostBody post={post} />;
  if (post.kind === "TEXT") return <TextPostBody post={post} />;
  return <ResourcePostBody post={post} />;
}

function mergeOptimisticComments({ deletedCommentIds, optimisticComments, savedComments }: {
  deletedCommentIds: Set<string>;
  optimisticComments: OptimisticComment[];
  savedComments: StudentPostComment[];
}): DisplayComment[] {
  const savedIds = new Set(
    savedComments.flatMap((comment) => [comment.id, ...comment.replies.map((reply) => reply.id)]),
  );
  const visibleSavedComments = savedComments
    .filter((comment) => !deletedCommentIds.has(comment.id))
    .map((comment): DisplayComment => ({
      ...comment,
      replies: comment.replies.filter((reply) => !deletedCommentIds.has(reply.id)),
    }));
  const visibleOptimisticComments = optimisticComments.filter(
    (comment) =>
      !deletedCommentIds.has(comment.id) &&
      (comment.status !== "sent" || !savedIds.has(comment.id)),
  );
  const roots = [...visibleSavedComments];
  for (const comment of visibleOptimisticComments) {
    if (comment.parentCommentId) {
      const parent = roots.find((root) => root.id === comment.parentCommentId);
      if (parent) parent.replies = [comment, ...parent.replies];
    } else {
      roots.unshift(comment);
    }
  }
  return roots;
}

// ── Comment status label ──────────────────────────────────────────────────────
function CommentStatusLabel({ comment, onRetry }: { comment: DisplayComment | DisplayReply; onRetry?: (commentId: string) => void }) {
  if (!("status" in comment)) return null;
  if (comment.status === "sending") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-600">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-400 dark:bg-slate-600" />
        Sending...
      </span>
    );
  }
  if (comment.status === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-400">
        Failed to send.
        <button
          type="button"
          onClick={() => onRetry?.(comment.id)}
          className="font-extrabold text-red-400 underline-offset-2 hover:underline"
        >
          Retry
        </button>
      </span>
    );
  }
  return null;
}

// ── Comment more menu ─────────────────────────────────────────────────────────
function CommentMoreMenu({ canDelete, commentId, deleting, onDelete }: {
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
        onClick={() => setOpen((v) => !v)}
        className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
      >
        <MoreHorizontal className="h-[14px] w-[14px]" strokeWidth={2} />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-8 z-30 w-32 overflow-hidden rounded-[12px] border border-slate-200/80 bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-white/[0.06] dark:bg-[#1a1a1a]"
        >
          <button
            type="button"
            role="menuitem"
            disabled={deleting}
            onClick={() => { setOpen(false); onDelete?.(commentId); }}
            className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] font-bold text-red-400 transition hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-500/10"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

// ── Comment card ──────────────────────────────────────────────────────────────
function CommentCard({ comment, deletingCommentIds, onDelete, onReply, onRetry, viewerUserId, resourceId }: {
  resourceId?: string;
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
        <Avatar imageUrl={comment.avatarImageUrl} initials={comment.avatarInitials} href={comment.profileHref} compact />
        {comment.replies.length > 0 ? (
          <div className="mt-2 h-full w-px bg-slate-200/80 dark:bg-white/[0.06]" />
        ) : null}
      </div>

      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1.5">
          {comment.profileHref ? (
            <Link
              href={comment.profileHref}
              className="truncate text-[13px] font-bold text-slate-900 transition hover:text-slate-600 dark:text-slate-100 dark:hover:text-slate-300"
            >
              {comment.author}
            </Link>
          ) : (
            <p className="truncate text-[13px] font-bold text-slate-900 dark:text-slate-100">{comment.author}</p>
          )}
          <span className="hidden text-[12px] text-slate-400 dark:text-slate-600 sm:inline">{comment.handle}</span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">{comment.time}</span>
          <CommentStatusLabel comment={comment} onRetry={onRetry} />
          <CommentMoreMenu
            canDelete={comment.authorUserId === viewerUserId && !("status" in comment)}
            commentId={comment.id}
            deleting={deletingCommentIds?.has(comment.id)}
            onDelete={onDelete}
          />
        </div>

        <p className="mt-1.5 text-[13px] leading-6 text-slate-700 dark:text-slate-300">{comment.body}</p>
        {"status" in comment && comment.status === "failed" && comment.error ? (
          <p className="mt-1 text-[11px] font-medium text-red-400">{comment.error}</p>
        ) : null}

        <div className="mt-1.5 flex items-center gap-4">
          <button
            type="button"
            onClick={() => onReply?.(comment)}
            className="text-[11.5px] font-bold text-slate-400 transition hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
          >
            Reply{comment.replies.length > 0 ? ` ${comment.replies.length}` : ""}
          </button>
          {resourceId ? (!comment.status || comment.status === "sent") ? <LocalLikeButton ariaLabel="Like comment" icon="thumbs-up" live={false} resourceId={resourceId} commentId={comment.id} initialLiked={comment.viewerLiked} initialLabel={comment.likes} className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-xs text-slate-500 dark:text-slate-400" /> : null : <ActionButton icon={Heart} label={comment.likes} />}
        </div>

        {comment.replies.map((reply) => (
          <div key={reply.id} className="mt-3 grid grid-cols-[36px_minmax(0,1fr)] gap-3">
            <Avatar imageUrl={reply.avatarImageUrl} initials={reply.avatarInitials} href={reply.profileHref} compact />
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                {reply.profileHref ? (
                  <Link href={reply.profileHref} className="truncate text-[13px] font-bold text-slate-900 transition hover:text-slate-600 dark:text-slate-100 dark:hover:text-slate-300">
                    {reply.author}
                  </Link>
                ) : (
                  <p className="truncate text-[13px] font-bold text-slate-900 dark:text-slate-100">{reply.author}</p>
                )}
                <span className="hidden text-[12px] text-slate-400 dark:text-slate-600 sm:inline">{reply.handle}</span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">{reply.time}</span>
                <CommentStatusLabel comment={reply} onRetry={onRetry} />
                <CommentMoreMenu
                  canDelete={reply.authorUserId === viewerUserId && !("status" in reply)}
                  commentId={reply.id}
                  deleting={deletingCommentIds?.has(reply.id)}
                  onDelete={onDelete}
                />
              </div>
              <p className="mt-1.5 text-[13px] leading-6 text-slate-700 dark:text-slate-300">{reply.body}</p>
              {"status" in reply && reply.status === "failed" && reply.error ? (
                <p className="mt-1 text-[11px] font-medium text-red-400">{reply.error}</p>
              ) : null}
              <div className="mt-1.5 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onReply?.(reply)}
                  className="text-[11.5px] font-bold text-slate-400 transition hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
                >
                  Reply
                </button>
                {resourceId ? (!reply.status || reply.status === "sent") ? <LocalLikeButton ariaLabel="Like comment" icon="thumbs-up" live={false} resourceId={resourceId} commentId={reply.id} initialLiked={reply.viewerLiked} initialLabel={reply.likes} className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-xs text-slate-500 dark:text-slate-400" /> : null : <ActionButton icon={Heart} label={reply.likes} />}
              </div>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

// ── Reply composer ────────────────────────────────────────────────────────────
function ReplyComposer({ draft, onCancel, onChange, onSubmit, post, replyingTo }: {
  draft: string;
  onCancel: () => void;
  onChange: (value: string) => void;
  onSubmit: () => void;
  post: StudentPost;
  replyingTo: DisplayComment | DisplayReply;
}) {
  return (
    <div className="mt-3 grid grid-cols-[36px_minmax(0,1fr)] gap-3 rounded-[14px] border border-slate-200/80 bg-white px-3 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
      <Avatar imageUrl={post.viewerImageUrl} initials={post.viewerInitials} compact />
      <div className="min-w-0">
        <p className="mb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-600">
          Replying to{" "}
          <span className="font-bold text-slate-900 dark:text-slate-100">
            {replyingTo.handle || replyingTo.author}
          </span>
        </p>
        <textarea
          autoFocus
          value={draft}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); onSubmit(); }
          }}
          rows={2}
          placeholder="Post your reply"
          className="min-h-10 w-full resize-none bg-transparent text-[13px] font-medium leading-6 text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-600"
        />
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-3 py-1.5 text-[12px] font-bold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={onSubmit}
            className="rounded-full bg-slate-950 px-4 py-1.5 text-[12px] font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 dark:disabled:bg-white/[0.06] dark:disabled:text-slate-600"
          >
            Reply
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Right rail section helper ─────────────────────────────────────────────────
function RailSection({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-white/[0.06] dark:bg-[#111] dark:shadow-none">
      <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-white/[0.06]">
        <Icon className="h-[14px] w-[14px] text-slate-400 dark:text-slate-600" strokeWidth={2.2} />
        <h2 className="text-[11px] font-black uppercase tracking-[0.09em] text-slate-400 dark:text-slate-600">{title}</h2>
      </div>
      <div className="px-4 py-3">{children}</div>
    </section>
  );
}

// ── Post right rail ───────────────────────────────────────────────────────────
function PostRightRail({ commentCount, post }: { commentCount: string; post: StudentPost }) {
  return (
    <aside className="hidden h-full w-[300px] shrink-0 overflow-y-auto border-l border-slate-200/80 px-4 py-4 dark:border-white/[0.06] lg:block xl:w-[336px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="space-y-3">

        {/* Activity */}
        <RailSection icon={MessageSquareText} title="Post activity">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[["Replies", commentCount], ["Reactions", post.likes], ["Views", post.views]].map(([label, value]) => (
              <div key={label} className="rounded-[10px] bg-slate-50 px-2 py-3 dark:bg-white/[0.04]">
                <p className="truncate text-[14px] font-black text-slate-900 dark:text-white">{value}</p>
                <p className="mt-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-400 dark:text-slate-600">{label}</p>
              </div>
            ))}
          </div>
        </RailSection>

        {/* Resource */}
        <RailSection icon={FileText} title="Resource">
          <p className="line-clamp-2 text-[12px] font-bold leading-5 text-slate-800 dark:text-slate-200">{post.fileName}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {[post.fileSize, post.pages, post.fileType].map((tag, index) => (
              <span key={`${tag}-${index}`} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-500 dark:bg-white/[0.06] dark:text-slate-500">
                {tag}
              </span>
            ))}
          </div>
          <Link
            href={post.previewHref}
            className="mt-3.5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[10px] bg-slate-950 px-4 text-[12px] font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
            Preview resource
          </Link>
        </RailSection>

        {/* Related materials */}
        <RailSection icon={TrendingUp} title="Related materials">
          {post.relatedResources.length > 0 ? (
            <div className="space-y-0.5">
              {post.relatedResources.map((resource) => (
                <Link
                  key={resource.id}
                  href={resource.href}
                  className="block rounded-[10px] px-2 py-2 transition hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-[52px] shrink-0 rounded-[7px] border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-center text-[9.5px] font-black text-slate-600 dark:border-white/[0.06] dark:bg-white/[0.04] dark:text-slate-400">
                      {resource.category}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-[12px] font-bold text-slate-800 dark:text-slate-200">{resource.title}</p>
                  </div>
                  <p className="mt-0.5 truncate pl-[60px] text-[10.5px] font-medium text-slate-400 dark:text-slate-600">
                    {resource.badge} / {resource.meta}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-[10px] bg-slate-50 px-3 py-3 text-[12px] leading-5 text-slate-400 dark:bg-white/[0.03] dark:text-slate-600">
              No related materials yet.
            </p>
          )}
        </RailSection>

        {/* Contributors */}
        <RailSection icon={UsersRound} title="Contributors">
          {post.topContributors.length > 0 ? (
            <div className="space-y-1">
              {post.topContributors.map((contributor) => (
                <Link
                  key={contributor.id}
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
                    <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-slate-950 text-[10px] font-black text-white dark:bg-white dark:text-slate-950">
                      {contributor.initials}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold text-slate-800 dark:text-slate-200">{contributor.name}</span>
                    <span className="block truncate text-[10.5px] text-slate-400 dark:text-slate-600">{contributor.meta}</span>
                  </span>
                  <span className="shrink-0 rounded-full border border-slate-200 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-500 transition group-hover:border-slate-950 group-hover:bg-slate-950 group-hover:text-white dark:border-white/[0.08] dark:text-slate-500 dark:group-hover:border-white dark:group-hover:bg-white dark:group-hover:text-slate-950">
                    View
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-[10px] bg-slate-50 px-3 py-3 text-[12px] leading-5 text-slate-400 dark:bg-white/[0.03] dark:text-slate-600">
              Contributor suggestions will appear as more uploads are added.
            </p>
          )}
        </RailSection>

        {/* Context */}
        <RailSection icon={Sparkles} title="Context">
          <div className="space-y-1.5">
            {[post.courseTitle, post.universityName, `Posted ${post.postedAt} / ${post.badge}`].map((item) => (
              <p key={item} className="rounded-[10px] bg-slate-50 px-3 py-2.5 text-[12px] leading-[1.5] text-slate-600 dark:bg-white/[0.03] dark:text-slate-400">
                {item}
              </p>
            ))}
          </div>
        </RailSection>

      </div>
    </aside>
  );
}

// ── Shell skeleton ────────────────────────────────────────────────────────────
function StudentPostShellSkeleton() {
  return (
    <div className="min-h-full w-full bg-[#f5f5f5] pb-[5.5rem] dark:bg-[#0d0d0d] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="mx-auto min-h-[100dvh] w-full max-w-[640px] bg-white dark:bg-[#111] md:h-full md:max-w-[1180px] md:border-x md:border-slate-200/80 dark:md:border-white/[0.06]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#111]/80">
          <div className="flex h-[52px] items-center justify-between px-3 sm:px-4">
            <StudentBackButton
              label="Go back"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
            />
            <div className="h-3.5 w-14 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          </div>
        </header>
        <div className="animate-pulse px-4 py-5 sm:px-5">
          <div className="flex gap-3">
            <div className="h-11 w-11 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="min-w-0 flex-1">
              <div className="h-4 w-36 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
              <div className="mt-2 h-3 w-52 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            </div>
          </div>
          <div className="mt-5 h-6 w-5/6 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-3 h-4 w-full rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-2 h-4 w-2/3 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-4 h-[72px] rounded-[14px] bg-slate-100 dark:bg-white/[0.06]" />
        </div>
      </div>
    </div>
  );
}

// ── Comment skeleton ──────────────────────────────────────────────────────────
function CommentSkeletonList() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="grid animate-pulse grid-cols-[36px_minmax(0,1fr)] gap-3">
          <div className="h-9 w-9 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          <div className="min-w-0">
            <div className="h-3.5 w-32 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="mt-2 h-3 w-full rounded-full bg-slate-100 dark:bg-white/[0.06]" />
            <div className="mt-1.5 h-3 w-3/5 rounded-full bg-slate-100 dark:bg-white/[0.06]" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Post content ──────────────────────────────────────────────────────────────
function StudentPostContent({
  initialCommentsActive, mode, onClose, post, showRightRail,
}: {
  initialCommentsActive: boolean;
  mode: "overlay" | "page" | "comments";
  onClose?: () => void;
  post: StudentPost;
  showRightRail: boolean;
}) {
  const [draftComment, setDraftComment] = useState("");
  const [composerError, setComposerError] = useState<string | null>(null);
  const [deletedCommentIds, setDeletedCommentIds] = useState<Set<string>>(() => new Set());
  const [deletingCommentIds, setDeletingCommentIds] = useState<Set<string>>(() => new Set());
  const [optimisticComments, setOptimisticComments] = useState<OptimisticComment[]>([]);
  const [replyDraft, setReplyDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<DisplayComment | DisplayReply | null>(null);
  const submitLockRef = useRef(false);
  const [loadedComments, setLoadedComments] = useState<StudentPostComment[] | null>(
    () => mode === "comments" ? null : readStudentCommentsSnapshot(post.id),
  );
  const [commentsActive, setCommentsActive] = useState(initialCommentsActive);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const commentsSectionRef = useRef<HTMLElement | null>(null);
  const commentsLoading = commentsActive && loadedComments === null;
  const commentsList = useMemo(
    () => mergeOptimisticComments({ deletedCommentIds, optimisticComments, savedComments: loadedComments ?? [] }),
    [deletedCommentIds, loadedComments, optimisticComments],
  );
  const liveCommentCount = commentsList.reduce((count, comment) => count + 1 + comment.replies.length, 0);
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
        commentsSectionRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    }
  }

  function reloadComments() {
    setCommentsActive(true);
    setCommentsError(null);
    setLoadedComments(null);
  }

  useEffect(() => {
    if (!commentsActive || loadedComments !== null) return;
    let cancelled = false;
    async function loadComments() {
      setCommentsError(null);
      try {
        const params = new URLSearchParams({ resourceId: post.id });
        const response = await clientRateLimitedFetch(
          `/api/student/comments?${params.toString()}`,
          { cache: "no-store" },
          { dedupe: true, key: `student-comments:${post.id}`, limit: 80, minIntervalMs: 0, windowMs: 10_000 },
        );
        const payload = (await response.json().catch(() => null)) as { comments?: StudentPostComment[]; error?: string } | null;
        if (!response.ok || !payload?.comments) throw new Error(payload?.error ?? "Could not load comments.");
        if (!cancelled) {
          writeStudentCommentsSnapshot(post.id, payload.comments);
          setLoadedComments(payload.comments);
        }
      } catch (error) {
        if (!cancelled) {
          setCommentsError(error instanceof Error ? error.message : "Could not load comments.");
          setLoadedComments([]);
        }
      }
    }
    void loadComments();
    return () => { cancelled = true; };
  }, [commentsActive, loadedComments, post.id]);

  async function sendOptimisticComment({ body, commentId, parentCommentId }: { body: string; commentId: string; parentCommentId?: string }) {
    setOptimisticComments((comments) =>
      comments.map((comment) => comment.id === commentId ? { ...comment, error: undefined, status: "sending" } : comment),
    );
    try {
      const response = await clientRateLimitedFetch("/api/student/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, parentCommentId, resourceId: post.id }),
      }, { key: `student-comment-create:${post.id}`, limit: 6, minIntervalMs: 800, windowMs: 30_000 });
      const payload = (await response.json().catch(() => null)) as { comment?: SavedCommentPayload; error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Could not post this comment.");
      if (!payload?.comment) throw new Error("The saved comment could not be read.");
      const savedComment = payload.comment;
      setOptimisticComments((comments) =>
        comments.map((comment) => comment.id === commentId ? { ...savedComment, status: "sent" as const } : comment),
      );
    } catch (error) {
      setOptimisticComments((comments) =>
        comments.map((comment) => comment.id === commentId
          ? { ...comment, error: error instanceof Error ? error.message : "Could not post this comment.", status: "failed" }
          : comment,
        ),
      );
    }
  }

  function submitComment(submittedBody?: string) {
    if (submitLockRef.current) return;
    const body = (submittedBody ?? draftComment).trim();
    if (!body) { setComposerError("Write a comment before sending."); return; }
    submitLockRef.current = true;
    window.setTimeout(() => { submitLockRef.current = false; }, 0);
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
    void sendOptimisticComment({ body: comment.body, commentId: comment.id, parentCommentId: comment.parentCommentId });
  }

  function submitReply(submittedBody?: string) {
    const body = (submittedBody ?? replyDraft).trim();
    if (!body || !replyingTo) return;
    const parentCommentId = "parentCommentId" in replyingTo && replyingTo.parentCommentId
      ? replyingTo.parentCommentId
      : replyingTo.id;
    const temporaryComment = createTemporaryComment({ body, parentCommentId, post });
    activateComments();
    setOptimisticComments((comments) => [temporaryComment, ...comments]);
    setReplyDraft("");
    setReplyingTo(null);
    void sendOptimisticComment({ body, commentId: temporaryComment.id, parentCommentId });
  }

  async function deleteComment(commentId: string) {
    if (deletingCommentIds.has(commentId)) return;
    setDeletingCommentIds((current) => new Set(current).add(commentId));
    try {
      const response = await clientRateLimitedFetch("/api/student/comments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId, resourceId: post.id }),
      }, { key: `student-comment-delete:${post.id}`, limit: 10, minIntervalMs: 400, windowMs: 30_000 });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Could not delete this comment.");
      setDeletedCommentIds((current) => new Set(current).add(commentId));
    } catch (error) {
      setComposerError(error instanceof Error ? error.message : "Could not delete this comment.");
    } finally {
      setDeletingCommentIds((current) => {
        const next = new Set(current);
        next.delete(commentId);
        return next;
      });
    }
  }

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("student-mobile-nav-visibility", { detail: { hidden: true } }));
    return () => {
      window.dispatchEvent(new CustomEvent("student-mobile-nav-visibility", { detail: { hidden: false } }));
    };
  }, []);

  if (mode === "comments") {
    return (
      <div className="flex h-full min-h-0 flex-col bg-white text-slate-900 dark:bg-[#111] dark:text-slate-100">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-white/10">
          <h2 className="text-[15px] font-bold">Comments <span className="ml-1 text-xs font-medium text-slate-500">{commentCountLabel}</span></h2>
          <button type="button" aria-label="Close comments" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-white/5"><X className="h-5 w-5" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {commentsError ? <div role="alert" className="py-4 text-sm text-red-500"><p>{commentsError}</p><button type="button" onClick={reloadComments} className="mt-2 min-h-11 font-semibold underline">Retry loading comments</button></div>
            : commentsLoading ? <CommentSkeletonList />
            : commentsList.length ? commentsList.map((comment) => <div key={comment.id} className="py-3">
              <CommentCard resourceId={post.id} comment={comment} deletingCommentIds={deletingCommentIds} onDelete={deleteComment}
                onReply={(target) => setReplyingTo(target)} onRetry={retryComment} viewerUserId={post.viewerUserId} />
            </div>)
            : <div className="py-12 text-center"><MessageCircle className="mx-auto mb-3 h-6 w-6 text-slate-400" /><p className="text-sm font-bold">No comments yet</p><p className="mt-1 text-xs text-slate-500">Be the first to start a discussion.</p></div>}
        </div>
        <FeedCommentComposer key={replyingTo?.id ?? "comment"} replyingTo={replyingTo?.author ?? null}
          onCancelReply={() => setReplyingTo(null)} error={composerError}
          onSubmit={(body) => { if (replyingTo) submitReply(body); else submitComment(body); }} />
      </div>
    );
  }

  return (
    <div className="min-h-full w-full max-w-full overflow-x-hidden bg-[#f5f5f5] pb-[5.5rem] dark:bg-[#0d0d0d] md:flex md:h-full md:flex-col md:overflow-hidden md:pb-0">
      <div className="w-full max-w-full overflow-x-hidden md:flex md:min-h-0 md:flex-1 md:overflow-hidden">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[640px] min-w-0 overflow-x-hidden md:h-full md:min-h-0 md:max-w-[1180px] xl:max-w-[1280px]">
          <div className="grid min-h-[100dvh] min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-x-hidden bg-white dark:bg-[#111] md:h-full md:min-h-0 md:border-x md:border-slate-200/80 dark:md:border-white/[0.06]">

            {/* Header */}
            <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#111]/80">
              <div className="flex h-[52px] items-center justify-between px-3 sm:px-4">
                {mode === "overlay" && onClose ? (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close post"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
                  >
                    <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.2} />
                  </button>
                ) : (
                  <StudentBackButton
                    label="Go back"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
                  />
                )}

                <div className="min-w-0 text-center">
                  <h1 className="text-[14px] font-black text-slate-900 dark:text-white">Post</h1>
                  <p className="hidden text-[11px] font-medium text-slate-400 dark:text-slate-600 sm:block">
                    {commentCountLabel} comments
                  </p>
                </div>

                <PostMenu post={post} />
              </div>
            </header>

            {/* Main */}
            <main className="min-h-0 min-w-0 overflow-x-hidden md:overflow-y-auto md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden">

              {/* Post article */}
              <article className="min-w-0 overflow-hidden border-b border-slate-200/80 px-4 py-5 dark:border-white/[0.06] sm:px-5">
                <div className="flex gap-3">
                  <Avatar imageUrl={post.authorImageUrl} initials={post.avatarInitials} href={post.authorProfileHref} />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Link
                        href={post.authorProfileHref}
                        className="truncate text-[13.5px] font-black text-slate-900 transition hover:text-slate-600 dark:text-slate-100 dark:hover:text-slate-300"
                      >
                        {post.author}
                      </Link>
                      {post.authorVerified ? (
                        <span className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-slate-950 text-white dark:bg-white dark:text-slate-950" title="Verified student">
                          <Check className="h-2 w-2" strokeWidth={3} />
                        </span>
                      ) : null}
                      <span className="truncate text-[12px] text-slate-400 dark:text-slate-600">{post.handle}</span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="shrink-0 text-[12px] text-slate-400 dark:text-slate-600">{post.postedAt}</span>
                    </div>
                    <p className="mt-0.5 flex items-start gap-1.5 text-[11.5px] font-semibold leading-5 text-slate-400 dark:text-slate-600">
                      <School className="mt-0.5 h-3 w-3 shrink-0" strokeWidth={2} />
                      <span>{post.universityName}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {post.tags.map((tag, index) => (
                    <span key={`${tag}-${index}`} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
                      {tag}
                    </span>
                  ))}
                </div>

                <PostPrimaryBody post={post} />

                <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12.5px] font-medium text-slate-400 dark:text-slate-600">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.08em] text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
                    {post.badge}
                  </span>
                  <span>{post.timestamp}</span>
                  <span className="text-slate-200 dark:text-slate-700">·</span>
                  <span>{post.views} Views</span>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-1 gap-y-1 border-y border-slate-200/80 py-2 dark:border-white/[0.06]">
                  <ActionButton icon={MessageCircle} label={commentCountLabel} onClick={() => activateComments({ scroll: true })} />
                  <ActionButton icon={Repeat2} label={post.reposts} />
                  <LocalLikeButton
                    initialLabel={post.likes}
                    initialLiked={Boolean(post.viewerLiked)}
                    resourceId={post.id}
                    viewerUserId={post.viewerUserId}
                    className="group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
                  />
                  <ActionButton icon={BarChart3} label={post.views} />
                  <PostBookmarkButton
                    initialBookmarked={Boolean(post.viewerBookmarked)}
                    resourceId={post.id}
                    className="group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-70 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
                  />
                  <ActionButton icon={ArrowUpFromLine} />
                </div>
              </article>

              {/* Comments section */}
              <section ref={commentsSectionRef} className="border-b border-slate-200/80 px-4 py-4 dark:border-white/[0.06] sm:px-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-black text-slate-900 dark:text-white">Comments</h2>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-400 transition hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-400"
                  >
                    Most relevant
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                </div>

                {!commentsActive ? (
                  <div className="mt-4 rounded-[14px] border border-dashed border-slate-200/80 bg-slate-50 px-4 py-6 text-center dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <MessageCircle className="mx-auto h-5 w-5 text-slate-300 dark:text-slate-700" strokeWidth={2.2} />
                    <p className="mt-2 text-[13px] font-black text-slate-900 dark:text-white">Comments are paused</p>
                    <p className="mt-1 text-[12px] leading-5 text-slate-400 dark:text-slate-600">
                      Open comments when you are ready to read or reply.
                    </p>
                    <button
                      type="button"
                      onClick={() => activateComments()}
                      className="mt-4 inline-flex h-8 items-center justify-center rounded-[10px] bg-slate-950 px-4 text-[12px] font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                    >
                      View comments
                    </button>
                  </div>
                ) : null}

                {commentsActive && commentsError ? (
                  <div className="mt-3 rounded-[12px] border border-red-200/80 bg-red-50 px-3.5 py-3 dark:border-red-500/20 dark:bg-red-500/10">
                    <p className="text-[12px] font-semibold text-red-600 dark:text-red-300">{commentsError}</p>
                    <button
                      type="button"
                      onClick={reloadComments}
                      className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[11.5px] font-bold text-red-600 transition hover:bg-red-50 dark:bg-white/10 dark:text-red-300 dark:hover:bg-white/15"
                    >
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Reload comments
                    </button>
                  </div>
                ) : null}

                {commentsActive ? (
                  <div className="mt-4 divide-y divide-slate-100 dark:divide-white/[0.04]">
                    {commentsLoading && commentsList.length === 0 ? (
                      <CommentSkeletonList />
                    ) : commentsList.length > 0 ? (
                      commentsList.map((comment, index) => (
                        <div key={comment.id} className={index === 0 ? "pb-3" : "py-3"}>
                          <CommentCard
                            comment={comment}
                            deletingCommentIds={deletingCommentIds}
                            onDelete={deleteComment}
                            onReply={(target) => { setReplyingTo(target); setReplyDraft(""); }}
                            onRetry={retryComment}
                            viewerUserId={post.viewerUserId}
                          />
                          {activeReplyParentId === comment.id && replyingTo ? (
                            <ReplyComposer
                              draft={replyDraft}
                              onCancel={() => { setReplyingTo(null); setReplyDraft(""); }}
                              onChange={(value) => setReplyDraft(clampRateLimitedInput(value, 2000))}
                              onSubmit={submitReply}
                              post={post}
                              replyingTo={replyingTo}
                            />
                          ) : null}
                        </div>
                      ))
                    ) : (
                      <div className="rounded-[14px] border border-dashed border-slate-200/80 bg-slate-50 px-4 py-6 text-center dark:border-white/[0.06] dark:bg-white/[0.02]">
                        <MessageCircle className="mx-auto h-5 w-5 text-slate-300 dark:text-slate-700" strokeWidth={2.2} />
                        <p className="mt-2 text-[13px] font-black text-slate-900 dark:text-white">No comments yet</p>
                        <p className="mt-1 text-[12px] leading-5 text-slate-400 dark:text-slate-600">
                          Start the discussion after reviewing the material.
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}
              </section>
            </main>

            {/* Comment composer */}
            <div className="fixed inset-x-0 bottom-0 z-40 w-full max-w-full border-t border-slate-200/80 bg-white/90 px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#111]/90 sm:px-5 md:sticky md:inset-auto md:z-30">
              <div className="flex items-center gap-3">
                <Avatar imageUrl={post.viewerImageUrl} initials={post.viewerInitials} compact />
                <div className="flex min-w-0 flex-1 items-end rounded-[20px] border border-slate-200/80 bg-[#f5f5f5] px-3.5 py-2 dark:border-white/[0.06] dark:bg-white/[0.04]">
                  <textarea
                    value={draftComment}
                    onChange={(event) => setDraftComment(clampRateLimitedInput(event.target.value, 2000))}
                    placeholder="Add a comment..."
                    rows={1}
                    onFocus={() => activateComments()}
                    className="max-h-24 min-h-6 min-w-0 flex-1 resize-none bg-transparent py-0.5 text-[13px] font-medium leading-6 text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-600"
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void submitComment(); }
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Attach image"
                    className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
                  >
                    <ImageIcon className="h-[15px] w-[15px]" strokeWidth={2.2} />
                  </button>
                  <button
                    type="button"
                    aria-label="Send comment"
                    onClick={() => void submitComment()}
                    disabled={!draftComment.trim()}
                    className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-950 text-white transition hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 dark:disabled:bg-white/[0.06] dark:disabled:text-slate-600"
                  >
                    <SendHorizonal className="h-[14px] w-[14px]" strokeWidth={2.4} />
                  </button>
                </div>
              </div>
              {composerError ? (
                <p className="mt-1 pl-12 text-[11px] font-medium text-red-400">{composerError}</p>
              ) : null}
            </div>
          </div>

          {showRightRail ? <PostRightRail commentCount={commentCountLabel} post={post} /> : null}
        </div>
      </div>
    </div>
  );
}

function FeedCommentComposer({ replyingTo, onCancelReply, onSubmit, error }: {
  replyingTo: string | null;
  onCancelReply: () => void;
  onSubmit: (body: string) => void;
  error: string | null;
}) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (replyingTo) inputRef.current?.focus(); }, [replyingTo]);
  function send() {
    const body = draft.trim();
    if (!body) return;
    onSubmit(body);
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "auto";
  }
  return <form onSubmit={(event) => { event.preventDefault(); send(); }} className="shrink-0 border-t border-slate-200 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 dark:border-white/10">
    {replyingTo ? <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-500"><span className="truncate">Replying to {replyingTo}</span><button type="button" onClick={onCancelReply} aria-label="Cancel reply" className="flex h-8 w-8 shrink-0 items-center justify-center"><X className="h-4 w-4" /></button></div> : null}
    <div className="flex items-end gap-2 rounded-3xl border border-slate-200 bg-slate-50 py-1.5 pl-4 pr-1.5 dark:border-white/10 dark:bg-white/5">
      <textarea ref={inputRef} aria-label={replyingTo ? "Write a reply" : "Write a comment"} value={draft} maxLength={2000} rows={1}
        placeholder={replyingTo ? "Write a reply" : "Start a discussion"}
        onChange={(event) => { setDraft(event.target.value); event.target.style.height = "auto"; event.target.style.height = `${Math.min(event.target.scrollHeight, 120)}px`; }}
        onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }}
        className="min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-6 outline-none placeholder:text-slate-500 sm:text-sm" />
      <button type="submit" disabled={!draft.trim()} aria-label={replyingTo ? "Send reply" : "Send comment"} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-950 text-white disabled:opacity-30 dark:bg-white dark:text-black"><SendHorizonal className="h-5 w-5" /></button>
    </div>
    {error ? <p role="alert" className="mt-2 text-xs text-red-500">{error}</p> : null}
  </form>;
}
