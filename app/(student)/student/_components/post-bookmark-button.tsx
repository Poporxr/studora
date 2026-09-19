"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Bookmark, Star, Plus } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

type PostBookmarkButtonProps = {
  children?: ReactNode;
  className?: string;
  initialBookmarked?: boolean;
  onChange?: (bookmarked: boolean) => void;
  resourceId: string;
  showLabel?: boolean;
  variant?: "default" | "feed";
};

export function PostBookmarkButton({
  children,
  className,
  initialBookmarked = false,
  onChange,
  resourceId,
  showLabel = false,
  variant = "default",
}: PostBookmarkButtonProps) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [pending, setPending] = useState(false);
  const { showToast } = useToast();
  const Icon = variant === "feed" ? Star : Bookmark;

  async function toggleBookmark() {
    if (pending) return;

    const nextBookmarked = !bookmarked;
    setBookmarked(nextBookmarked);
    setPending(true);

    try {
      const response = await clientRateLimitedFetch(
        "/api/student/post-bookmarks",
        {
          body: JSON.stringify({
            bookmarked: nextBookmarked,
            resourceId,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        },
        {
          key: `student-post-bookmark:${resourceId}`,
          limit: 30,
          minIntervalMs: 250,
          windowMs: 20_000,
        },
      );
      const payload = (await response.json().catch(() => null)) as {
        bookmarked?: boolean;
        error?: string;
      } | null;

      if (!response.ok || typeof payload?.bookmarked !== "boolean") {
        throw new Error(payload?.error ?? "Bookmark could not be updated.");
      }

      setBookmarked(payload.bookmarked);
      onChange?.(payload.bookmarked);
      showToast({
        title: payload.bookmarked ? "Post bookmarked" : "Bookmark removed",
        description: payload.bookmarked
          ? "You can find it in Bookmarks."
          : "This post was removed from Bookmarks.",
        variant: payload.bookmarked ? "success" : "info",
      });
    } catch (error) {
      setBookmarked(bookmarked);
      showToast({
        title: "Bookmark not updated",
        description:
          error instanceof Error
            ? error.message
            : "Please check your connection and try again.",
        variant: "error",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      aria-label={variant === "feed" ? (bookmarked ? "Unstar post" : "Star post") : (bookmarked ? "Remove post bookmark" : "Bookmark post")}
      aria-pressed={bookmarked}
      disabled={pending}
      onClick={toggleBookmark}
      className={
        className ??
        "group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] disabled:opacity-70"
      }
    >
      {children ?? (
        <span className="relative inline-flex">
        <Icon
          className={`${variant === "feed" ? "h-[21px] w-[21px]" : "h-4 w-4"} transition ${
            bookmarked
              ? "fill-[var(--student-accent)] text-[var(--student-accent)]"
              : ""
          }`}
          strokeWidth={2}
        />
        {variant === "feed" && !bookmarked ? <Plus aria-hidden="true" className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-white dark:bg-[#0d0d0d]" strokeWidth={2.5} /> : null}
        </span>
      )}
      {showLabel ? <span>{bookmarked ? "Bookmarked" : "Bookmark"}</span> : null}
    </button>
  );
}
