"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpFromLine,
  BarChart3,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  Eye,
  Heart,
  Image as ImageIcon,
  MessageSquareText,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  SendHorizonal,
} from "lucide-react";

import { StudentBackButton } from "./student-back-button";
import type { StudentPost, StudentPostComment } from "./student-post-data";

function Avatar({
  initials,
  href,
  compact = false,
}: {
  initials: string;
  href?: string;
  compact?: boolean;
}) {
  const avatar = (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#4f46e5,#7c3aed)] font-black text-white ring-2 ring-white dark:ring-slate-950 ${
        compact ? "h-9 w-9 text-[11px]" : "h-11 w-11 text-[12px]"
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

function ActionButton({
  icon: Icon,
  label,
}: {
  icon: LucideIcon;
  label?: string;
}) {
  return (
    <button
      type="button"
      className="inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
    >
      <Icon className="h-4 w-4" strokeWidth={2} />
      {label ? <span className="tabular-nums">{label}</span> : null}
    </button>
  );
}

function PostMenu({ previewHref }: { previewHref: string }) {
  const [open, setOpen] = useState(false);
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
        className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
      >
        <MoreHorizontal className="h-5 w-5" strokeWidth={2.2} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-10 z-40 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_48px_rgba(15,23,42,0.16)] dark:border-slate-800 dark:bg-slate-950"
        >
          <Link
            href={previewHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
            Preview resource
          </Link>

          <Link
            href={previewHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2.2} />
            Open material
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function FileCard({ post }: { post: StudentPost }) {
  return (
    <Link
      href={post.previewHref}
      className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/5"
    >
      <div className="relative flex h-12 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500 text-[10px] font-black text-white shadow-sm">
        <span className="absolute right-0 top-0 h-3 w-3 rounded-bl-md rounded-tr-xl bg-red-300" />
        {post.fileType}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-slate-950 dark:text-white">
          {post.fileName}
        </p>
        <p className="mt-1 text-[12px] font-medium text-slate-500 dark:text-slate-400">
          {post.fileSize} | {post.pages}
        </p>
      </div>

      <Eye className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={2.2} />
    </Link>
  );
}

function CommentCard({ comment }: { comment: StudentPostComment }) {
  return (
    <article className="grid grid-cols-[36px_minmax(0,1fr)] gap-3">
      <div className="flex flex-col items-center">
        <Avatar initials={comment.avatarInitials} compact />

        {comment.replies.length > 0 ? (
          <div className="mt-2 h-full w-px bg-slate-200 dark:bg-slate-800" />
        ) : null}
      </div>

      <div className="min-w-0 pb-4">
        <div className="flex min-w-0 items-center gap-1.5">
          <p className="truncate text-[13px] font-bold text-slate-950 dark:text-white">
            {comment.author}
          </p>
          <span className="text-[12px] text-slate-400">{comment.handle}</span>
          <span className="text-[12px] text-slate-300">·</span>
          <span className="text-[12px] text-slate-400">{comment.time}</span>
        </div>

        <p className="mt-1.5 text-[13px] leading-6 text-slate-700 dark:text-slate-300">
          {comment.body}
        </p>

        <div className="mt-2 flex items-center gap-6">
          <ActionButton icon={MessageCircle} label="1" />
          <ActionButton icon={Repeat2} />
          <ActionButton icon={Heart} label={comment.likes} />
        </div>

        {comment.replies.map((reply) => (
          <div
            key={reply.id}
            className="mt-4 grid grid-cols-[36px_minmax(0,1fr)] gap-3"
          >
            <Avatar initials={reply.avatarInitials} compact />

            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <p className="truncate text-[13px] font-bold text-slate-950 dark:text-white">
                  {reply.author}
                </p>
                <span className="text-[12px] text-slate-400">
                  {reply.handle}
                </span>
                <span className="text-[12px] text-slate-300">·</span>
                <span className="text-[12px] text-slate-400">
                  {reply.time}
                </span>
              </div>

              <p className="mt-1.5 text-[13px] leading-6 text-slate-700 dark:text-slate-300">
                {reply.body}
              </p>

              <div className="mt-2 flex items-center gap-6">
                <ActionButton icon={MessageCircle} label="0" />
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

export function StudentPostPage({ post }: { post: StudentPost }) {
  const [draftComment, setDraftComment] = useState("");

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
    <div className="min-h-full bg-white dark:bg-slate-950">
      <div className="mx-auto grid min-h-[100dvh] w-full max-w-[640px] xl:max-w-[1000px] xl:grid-cols-[minmax(0,640px)_320px]">
        <div className="grid min-h-[100dvh] min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] border-x border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-950">
          <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
            <div className="flex h-14 items-center justify-between px-3 sm:px-4">
              <StudentBackButton
                fallbackHref="/student/dashboard"
                label="Go back"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
              />

              <div className="min-w-0 text-center">
                <h1 className="text-[16px] font-extrabold text-slate-950 dark:text-white">
                  Post
                </h1>
                <p className="hidden text-[11px] font-medium text-slate-400 sm:block">
                  {post.comments} comments
                </p>
              </div>

              <PostMenu previewHref={post.previewHref} />
            </div>
          </header>

          <main className="min-h-0">
            <article className="border-b border-slate-100 px-4 py-5 dark:border-slate-800 sm:px-5">
              <div className="flex gap-3">
                <Avatar initials={post.avatarInitials} href={post.authorProfileHref} />

                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Link
                      href={post.authorProfileHref}
                      className="truncate text-[14px] font-extrabold text-slate-950 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-300"
                    >
                      {post.author}
                    </Link>

                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>

                    <span className="truncate text-[12px] text-slate-400">
                      {post.handle}
                    </span>
                  </div>

                  <p className="mt-1 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                    UNILAG | {post.courseTitle} | {post.postedAt}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <h2 className="mt-4 text-[21px] font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-[22px]">
                {post.title}
              </h2>

              <p className="mt-2 text-[15px] leading-7 text-slate-600 dark:text-slate-300">
                {post.description}
              </p>

              <FileCard post={post} />

              <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-[13px] font-medium text-slate-500 dark:text-slate-400">
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold uppercase text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                  {post.badge}
                </span>
                <span>{post.timestamp}</span>
                <span>|</span>
                <span>{post.views} Views</span>
              </div>

              <div className="mt-4 flex items-center justify-between border-y border-slate-100 py-2 dark:border-slate-800">
                <ActionButton icon={MessageCircle} label={post.comments} />
                <ActionButton icon={Repeat2} label={post.reposts} />
                <ActionButton icon={Heart} label={post.likes} />
                <ActionButton icon={BarChart3} label={post.views} />
                <ActionButton icon={Bookmark} />
                <ActionButton icon={ArrowUpFromLine} />
              </div>
            </article>

            <section className="border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-extrabold text-slate-950 dark:text-white">
                  Comments
                </h2>

                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  Most relevant
                  <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              </div>

              <div className="mt-4 space-y-1">
                {post.commentsList.map((comment) => (
                  <CommentCard key={comment.id} comment={comment} />
                ))}
              </div>
            </section>
          </main>

          <div className="sticky bottom-0 z-30 border-t border-slate-100 bg-white px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-slate-950 sm:px-5">
            <div className="flex items-center gap-3">
              <Avatar initials="SA" compact />

              <div className="flex min-w-0 flex-1 items-end rounded-[22px] bg-slate-100 px-4 py-2 dark:bg-slate-900">
                <textarea
                  value={draftComment}
                  onChange={(event) => setDraftComment(event.target.value)}
                  placeholder="Add a comment..."
                  rows={1}
                  className="max-h-28 min-h-8 min-w-0 flex-1 resize-none bg-transparent py-1 text-[13px] font-medium leading-6 text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                />

                <button
                  type="button"
                  aria-label="Attach image"
                  className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <ImageIcon className="h-4 w-4" strokeWidth={2.2} />
                </button>

                <button
                  type="button"
                  aria-label="Send comment"
                  disabled={!draftComment.trim()}
                  className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:bg-slate-300 disabled:text-white dark:disabled:bg-slate-700"
                >
                  <SendHorizonal className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <aside className="hidden min-w-0 border-r border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-950 xl:block">
          <div className="sticky top-0 space-y-3 px-4 py-4">
            <section className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex items-center gap-2">
                <MessageSquareText
                  className="h-4 w-4 text-indigo-600 dark:text-indigo-300"
                  strokeWidth={2.3}
                />
                <h2 className="text-[14px] font-extrabold text-slate-950 dark:text-white">
                  Discussion
                </h2>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white px-2 py-3 dark:bg-slate-950">
                  <p className="text-[15px] font-extrabold text-slate-950 dark:text-white">
                    {post.comments}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold uppercase text-slate-400">
                    Replies
                  </p>
                </div>
                <div className="rounded-xl bg-white px-2 py-3 dark:bg-slate-950">
                  <p className="text-[15px] font-extrabold text-slate-950 dark:text-white">
                    {post.likes}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold uppercase text-slate-400">
                    Saves
                  </p>
                </div>
                <div className="rounded-xl bg-white px-2 py-3 dark:bg-slate-950">
                  <p className="text-[15px] font-extrabold text-slate-950 dark:text-white">
                    {post.views}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold uppercase text-slate-400">
                    Views
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <h2 className="text-[14px] font-extrabold text-slate-950 dark:text-white">
                Resource
              </h2>
              <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
                {post.fileName}
              </p>
              <Link
                href={post.previewHref}
                className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-4 text-[12px] font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                Preview resource
              </Link>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}
