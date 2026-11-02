"use client";

import { StudentAvatar } from "./student-avatar";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Check, Drone, MoreHorizontal, Building2, MessageCircleMore, Upload, EyeOff, Link2, Flag, X, ThumbsUp, Star } from "lucide-react";
import { ExpandableDescription } from "./expandable-description";
import { LocalLikeButton } from "./local-like-button";
import { PostBookmarkButton } from "./post-bookmark-button";
import { StudentResourceReportDialog } from "./student-resource-report-dialog";
import { buildStudentPostSnapshot } from "./student-post-transfer";
import { useToast } from "@/components/providers/toast-provider";
import type { StudentPost } from "./student-post-data";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";
import { Dialog } from "radix-ui";
import { StudentFeedPreview } from "../home/student-feed-preview";
import { requestGuestAuthentication } from "./student-account-drawer";

export type StudentDashboardFeedItem = {
  guestAuthHref?: string;
  id: string;
  author: string;
  authorId: string | null;
  authorHandle: string;
  authorImageUrl: string | null;
  authorProfileHref: string;
  authorVerified: boolean;
  subscriptionBadge?: boolean;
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
  universityId?: string;
  views: string;
  thumbnailUrl?: string | null;
  departmentName?: string;
  levelLabel?: string;
  previewPages?: { imageUrl: string; width: number; height: number; pageNumber: number; blurhash?: string | null }[];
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

export type StudentDashboardViewer = {
  subscriptionBadge?: boolean;
  academic?: {
    department: string;
    level: string;
    university: string;
  };
  imageUrl: string | null;
  initials: string;
  userId: string;
};

export const toneConfig: Record<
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

function FeedAction({
  icon: Icon,
  label,
  ariaLabel,
  accent,
  href,
  className: customClassName,
  onClick,
  onMouseEnter,
  onTouchStart,
}: {
  icon: LucideIcon;
  label?: string;
  ariaLabel: string;
  accent?: boolean;
  href?: string;
  className?: string;
  onClick?: (
    event: ReactMouseEvent<HTMLAnchorElement | HTMLButtonElement>,
  ) => void;
  onMouseEnter?: () => void;
  onTouchStart?: (event: ReactTouchEvent<HTMLAnchorElement>) => void;
}) {
  const baseClass = `group inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-md px-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2`;
  const colorClass = customClassName || (
    accent
      ? "text-[var(--student-accent)] hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent-strong)]"
      : "text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-600 dark:hover:bg-white/[0.06] dark:hover:text-slate-400"
  );
  const className = `${baseClass} ${colorClass}`;
  const content = (
    <>
      <Icon
        className="h-5 w-5 shrink-0"
        strokeWidth={2}
      />
      {label && Number.parseFloat(label.replace(/,/g, "")) > 0 ? <span className="text-[11px] tabular-nums">{label}</span> : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        prefetch={false}
        className={className}
        aria-label={ariaLabel}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onTouchStart={onTouchStart}
      >
        {content}
      </Link>
    );
  }

  return (
    <button type="button" aria-label={ariaLabel} className={className} onClick={onClick}>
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

function DeptAvatar({ item, viewer }: { item: StudentDashboardFeedItem; viewer: StudentDashboardViewer }) {
  return <Link href={item.authorProfileHref} aria-label={`Open ${item.author} profile`} className="shrink-0"><StudentAvatar imageUrl={getCardAvatarImageUrl(item, viewer)} name={item.author} initials={item.departmentInitials} size={40} subscriptionBadge={item.subscriptionBadge} /></Link>;
}

const untitledPostTitle = "Untitled post";

export function buildQuizSagePrompt(item: StudentDashboardFeedItem) {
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

function FeedTextPostContent({ item, renderActions }: { item: StudentDashboardFeedItem; renderActions: (closePreview: () => void) => React.ReactNode }) {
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
          text={item.description.replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase())}
          className={`${hasVisibleTitle ? "mt-1" : "mt-2"} text-sm font-normal leading-6 text-slate-700 dark:text-slate-300`}
        />
      ) : null}
      {item.mediaUrl ? (
        <div className="mt-3"><StudentFeedPreview item={item} renderActions={renderActions} /></div>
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
              aria-pressed={mine}
              className={`relative w-full overflow-hidden rounded-[4px] border px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--student-accent)] ${
                mine
                  ? "border-[var(--student-accent)] bg-[var(--student-accent-soft)]"
                  : "border-slate-200 bg-white hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
              }`}
            >
              {showResults ? (
                <span
                  className="absolute inset-y-0 left-0 bg-[var(--student-accent)]/[0.08] transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${percent}%` }}
                />
              ) : null}
              <span className="relative flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-3 text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                  <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${mine ? "border-[var(--student-accent)] bg-[var(--student-accent)] text-white" : "border-slate-300 dark:border-white/25"}`}>{mine ? <Check size={12} strokeWidth={3} /> : null}</span>
                  {option.text}
                </span>
                {showResults && percent > 0 ? (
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
        {totalVotes > 0 ? `${totalVotes} ${totalVotes === 1 ? "vote" : "votes"} - ` : ""}{showResults ? "You voted" : "Tap to vote"}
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
              ? "border-[var(--student-accent)] bg-[var(--student-accent-soft)] text-[var(--student-text)]"
              : mine
                ? "border-slate-400 bg-slate-100 text-slate-800 dark:border-white/30 dark:bg-white/10 dark:text-slate-200"
                : "border-slate-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.03]";

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onAnswer(option.id)}
              disabled={answered}
              aria-pressed={mine}
              className={`flex w-full items-center justify-between gap-3 rounded-[4px] border px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--student-accent)] ${stateClass}`}
            >
              <span className="flex min-w-0 items-center gap-3 text-[13px] font-semibold">
                <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${correct || mine ? "border-[var(--student-accent)] bg-[var(--student-accent)] text-white" : "border-slate-300 dark:border-white/25"}`}>{correct || mine ? <Check size={12} strokeWidth={3} /> : null}</span>
                {option.text}
              </span>
              {answered && (correct || mine) ? <span className="shrink-0 text-[10px] font-semibold">{correct ? "Correct answer" : "Your answer"}</span> : null}
            </button>
          );
        })}
      </div>
      <p className={`mt-2 text-[11.5px] font-bold ${answer ? answer.isCorrect ? "text-[var(--student-accent)]" : "text-slate-500 dark:text-slate-400" : "text-slate-400 dark:text-slate-600"}`}>
        {answer ? answer.isCorrect ? "Correct." : "Not quite. The right answer is highlighted." : "Tap an option to answer"}
      </p>
    </div>
  );
}

export function StudentFeedCard({
  active,
  commentLabel,
  item,
  onOpenPost,
  onOpenSage,
  onBookmarkChange,
  showUniversity,
  viewer,
}: {
  active: boolean;
  commentLabel?: string;
  item: StudentDashboardFeedItem;
  onOpenPost?: (post: StudentPost, options?: { commentsActive?: boolean }) => void;
  onOpenSage?: (item: StudentDashboardFeedItem) => void;
  onBookmarkChange?: (bookmarked: boolean) => void;
  showUniversity: boolean;
  viewer: StudentDashboardViewer;
}) {
  const [localItem, setFeedItem] = useState(item);
  const [sourceItem, setSourceItem] = useState(item);
  if (sourceItem !== item) {
    setSourceItem(item);
    setFeedItem((current) => ({
      ...item,
      likes: sourceItem.likes === item.likes ? current.likes : item.likes,
      viewerLiked: sourceItem.viewerLiked === item.viewerLiked ? current.viewerLiked : item.viewerLiked,
      viewerBookmarked: sourceItem.viewerBookmarked === item.viewerBookmarked ? current.viewerBookmarked : item.viewerBookmarked,
      pollOptions: sourceItem.pollOptions === item.pollOptions ? current.pollOptions : item.pollOptions,
      viewerPollVoteOptionId: sourceItem.viewerPollVoteOptionId === item.viewerPollVoteOptionId ? current.viewerPollVoteOptionId : item.viewerPollVoteOptionId,
      viewerQuizAnswer: sourceItem.viewerQuizAnswer === item.viewerQuizAnswer ? current.viewerQuizAnswer : item.viewerQuizAnswer,
    }));
  }
  // Server refreshes can add previews without discarding local action state.
  const feedItem = {
    ...item,
    likes: localItem.likes,
    viewerLiked: localItem.viewerLiked,
    viewerBookmarked: localItem.viewerBookmarked,
    pollOptions: localItem.pollOptions,
    viewerPollVoteOptionId: localItem.viewerPollVoteOptionId,
    viewerQuizAnswer: localItem.viewerQuizAnswer,
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [hiding, setHiding] = useState(false);
  const { showToast } = useToast();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const getPostSnapshot = () => buildStudentPostSnapshot({ item: { ...feedItem, comments: commentLabel ?? feedItem.comments }, viewer });
  const affiliation = showUniversity ? item.universityName : item.departmentName;
  const level = item.levelLabel?.replace(/\blevel\b/gi, "").trim();

  const hidePost = async () => {
    if (item.guestAuthHref) { requestGuestAuthentication(item.guestAuthHref); return; }
    if (hiding) return;
    setHiding(true);
    try {
      const response = await clientRateLimitedFetch("/api/student/feed/actions/not-interested", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resourceId: item.id }),
      }, { key: "feed-not-interested", limit: 20, minIntervalMs: 400, windowMs: 60_000 });
      if (!response.ok) throw new Error("Could not hide this post. Please try again.");
      setHidden(true);
      window.dispatchEvent(new CustomEvent("studora-feed-hidden", { detail: item.id }));
      showToast({ title: "Post hidden", variant: "success" });
    } catch {
      showToast({ title: "Could not hide this post. Please try again.", variant: "error" });
    } finally { setHiding(false); }
  };

  const handlePollVote = async (optionId: string) => {
    if (item.guestAuthHref) { requestGuestAuthentication(item.guestAuthHref); return; }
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
    if (item.guestAuthHref) { requestGuestAuthentication(item.guestAuthHref); return; }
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
    if (!menuOpen) return;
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
  }, [menuOpen]);

  const renderActions = (closePreview?: () => void) => item.guestAuthHref ? (
    <div className="flex min-h-[44px] items-center justify-between gap-1">
      <div className="flex items-center">
        <FeedAction icon={ThumbsUp} label={item.likes} ariaLabel="Sign in to like" href={item.guestAuthHref} />
        <FeedAction icon={MessageCircleMore} label={item.comments} ariaLabel="Sign in to comment" href={item.guestAuthHref} />
      </div>
      <div className="flex items-center">
        {item.kind === "RESOURCE" || item.kind === "QUIZ" ? <FeedAction icon={Drone} ariaLabel="Sign in to use Sage" href={item.guestAuthHref} /> : null}
        <FeedAction icon={Star} ariaLabel="Sign in to save" href={item.guestAuthHref} />
        <FeedAction icon={Upload} ariaLabel="Share post" onClick={() => setShareOpen(true)} />
      </div>
    </div>
  ) : (
    <div className="flex min-h-[44px] items-center justify-between gap-1">
      <div className="flex items-center">
        <LocalLikeButton
          key={`like:${feedItem.viewerLiked}:${feedItem.likes}`}
          icon="thumbs-up" ariaLabel="Like post"
          initialLabel={feedItem.likes} initialLiked={Boolean(feedItem.viewerLiked)} live={false}
          resourceId={feedItem.id} viewerUserId={viewer.userId}
          onChange={(liked, likes) => setFeedItem((current) => ({ ...current, viewerLiked: liked, likes }))}
          className="group inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-md text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"
          iconClassName="h-5 w-5"
        />
        <FeedAction icon={MessageCircleMore} label={commentLabel ?? item.comments} ariaLabel="Open discussions"
          className="min-w-10 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"
          onClick={() => { closePreview?.(); onOpenPost?.(getPostSnapshot(), { commentsActive: true }); }} />
      </div>
      <div className="flex items-center">
        {feedItem.kind === "RESOURCE" || feedItem.kind === "QUIZ" ? (
          <FeedAction icon={Drone} ariaLabel="Ask Sage"
            onClick={(event) => {
              if (!onOpenSage || !window.matchMedia("(min-width: 1024px)").matches || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              closePreview?.();
              onOpenSage(feedItem);
            }}
            href={feedItem.kind === "RESOURCE" ? `/student/sage?resourceId=${encodeURIComponent(feedItem.id)}` : `/student/sage?prefill=${encodeURIComponent(buildQuizSagePrompt(feedItem))}`}
            className="text-violet-500 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-500/10" />
        ) : null}
        <PostBookmarkButton key={`star:${feedItem.viewerBookmarked}`} variant="feed"
          initialBookmarked={Boolean(feedItem.viewerBookmarked)} resourceId={feedItem.id}
          onChange={(viewerBookmarked) => {
            setFeedItem((current) => ({ ...current, viewerBookmarked }));
            onBookmarkChange?.(viewerBookmarked);
          }}
          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-70 dark:text-slate-400 dark:hover:bg-white/[0.06]" />
        <FeedAction icon={Upload} ariaLabel="Share post" onClick={() => setShareOpen(true)} />
      </div>
    </div>
  );

  return (
    <>
      <article hidden={hidden} data-feed-item-id={item.id} data-active={active}
        className="relative border-b border-slate-200/80 bg-white px-3 pt-3 dark:border-white/[0.08] dark:bg-[#0d0d0d]">
        <div className="flex items-start gap-3">
          <div className="shrink-0 pt-1">
            <DeptAvatar item={item} viewer={viewer} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex h-5 min-w-0 items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Link href={item.authorProfileHref} className="truncate text-[15px] font-black leading-[18px] text-slate-900 dark:text-slate-100">{item.author}</Link>
                {item.authorVerified ? <span title="Verified student" className="flex h-[15px] w-[15px] shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white dark:text-black"><Check className="h-2.5 w-2.5" strokeWidth={3} /></span> : null}
              </div>
              <div className="flex shrink-0 items-center gap-2 text-slate-500 dark:text-slate-400">
                <span className="text-[13px] font-semibold">{item.time}</span>
                <div className="relative" ref={menuRef}>
                  <button type="button" aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Post options" onClick={() => setMenuOpen((v) => !v)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-white/[0.06]">
                    <MoreHorizontal className="h-5 w-5" strokeWidth={2} />
                  </button>
                  {menuOpen ? <div role="menu" className="absolute right-0 top-9 z-40 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-white/10 dark:bg-[#1a1a1a]">
                    <button type="button" role="menuitem" disabled={hiding} onClick={() => { setMenuOpen(false); void hidePost(); }} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5"><EyeOff className="h-4 w-4" />Not interested</button>
                    <button type="button" role="menuitem" onClick={async () => {
                      setMenuOpen(false);
                      try { await navigator.clipboard.writeText(new URL(feedItem.href, window.location.origin).href); showToast({ title: "Link copied", variant: "success" }); }
                      catch { showToast({ title: "Could not copy the link", variant: "error" }); }
                    }} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5"><Link2 className="h-4 w-4" />Copy link</button>
                    <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); if (item.guestAuthHref) { requestGuestAuthentication(item.guestAuthHref); return; } setReportOpen(true); }} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"><Flag className="h-4 w-4" />Report post</button>
                  </div> : null}
                </div>
              </div>
            </div>
            <div className="mt-0.5 flex min-w-0 flex-col items-start gap-0.5">
              {level ? <span className="rounded-md bg-slate-500/10 px-1.5 py-0.5 text-[10px] font-bold leading-3 text-slate-500 dark:bg-slate-400/20 dark:text-slate-300">{level} Level</span> : null}
              {!showUniversity && item.kind !== "RESOURCE" ? <p className="max-w-full truncate text-xs font-medium leading-4 text-slate-500 dark:text-slate-400">{item.authorHandle}</p> : null}
              {affiliation ? <p className="flex max-w-full items-center gap-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400"><Building2 className="h-3 w-3 shrink-0" /><span className="truncate">{item.universityId ? <Link href={`/student/university/${item.universityId}`} className="hover:text-[var(--student-accent)] hover:underline">{affiliation}</Link> : affiliation}</span></p> : null}
            </div>
          </div>
        </div>
        <div className="mt-3">
          {feedItem.kind === "RESOURCE" ? <>
            {feedItem.description ? <ExpandableDescription text={feedItem.description.replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase())} collapsedLines={3} className="text-sm font-normal leading-6 text-slate-700 dark:text-slate-300" /> : null}
            <div className={feedItem.description ? "mt-3" : ""}>
              <StudentFeedPreview item={feedItem} renderActions={renderActions} />
            </div>
          </> : feedItem.kind === "POLL" ? <FeedPollContent item={feedItem} onVote={handlePollVote} />
            : feedItem.kind === "QUIZ" ? <FeedQuizContent item={feedItem} onAnswer={handleQuizAnswer} />
            : <FeedTextPostContent item={feedItem} renderActions={renderActions} />}
        </div>
        {renderActions()}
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
    if (item.guestAuthHref) return;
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
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[91] max-h-[calc(100dvh-32px)] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 overflow-y-auto rounded-[32px] bg-white p-6 text-slate-950 shadow-2xl outline-none dark:bg-[#141414] dark:text-white md:bottom-auto md:top-1/2 md:-translate-y-1/2">
          <div className="flex items-center justify-between">
            <Upload className="h-7 w-7 text-[#1d9bf0]" />
            <Dialog.Close aria-label="Close share dialog" className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5"><X size={23} /></Dialog.Close>
          </div>
          <Dialog.Title className="mt-3 text-xl font-bold tracking-tight">Share post</Dialog.Title>
          <Dialog.Description className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.title}</Dialog.Description>
          <div className={`mt-6 grid gap-3 ${canUseNativeShare ? "grid-cols-2" : "grid-cols-1"}`}>
            <button type="button" onClick={handleCopy} className="flex min-h-11 items-center justify-center rounded-full bg-slate-100 px-3 text-center text-sm font-bold dark:bg-white/10">Copy link</button>
            {canUseNativeShare ? <button type="button" onClick={handleNativeShare} className="flex min-h-11 items-center justify-center rounded-full bg-[#1d9bf0] px-3 text-center text-sm font-bold text-white">Share</button> : null}
          </div>
          {status !== "idle" ? <p role="status" className="mt-3 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-300">{status === "copied" ? "Link copied." : "Shared."}</p> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
