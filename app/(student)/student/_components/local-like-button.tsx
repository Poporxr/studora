"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { Heart, ThumbsUp } from "lucide-react";

import { api } from "@/convex/_generated/api";
import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

function parseCompactNumber(value?: string) {
  if (!value) return null;

  const normalized = value.trim().replace(/,/g, "");
  const match = normalized.match(/^(\d+(?:\.\d+)?)([KMB])?$/i);
  if (!match) return null;

  const number = Number(match[1]);
  if (!Number.isFinite(number)) return null;

  const suffix = match[2]?.toUpperCase();
  const multiplier = suffix === "B" ? 1_000_000_000 : suffix === "M" ? 1_000_000 : suffix === "K" ? 1_000 : 1;

  return Math.round(number * multiplier);
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    notation: value >= 1000 ? "compact" : "standard",
  }).format(value);
}

export function LocalLikeButton({
  ariaLabel = "Like resource",
  className,
  iconClassName = "h-4 w-4",
  icon = "heart",
  onChange,
  initialLabel,
  initialLiked = false,
  labelClassName = "tabular-nums",
  live = true,
  resourceId,
  commentId,
  showLabel = true,
  viewerUserId,
}: {
  ariaLabel?: string;
  className: string;
  iconClassName?: string;
  icon?: "heart" | "thumbs-up";
  onChange?: (liked: boolean, label: string) => void;
  initialLabel?: string;
  initialLiked?: boolean;
  labelClassName?: string;
  live?: boolean;
  resourceId?: string;
  commentId?: string;
  showLabel?: boolean;
  viewerUserId?: string;
}) {
  const liveSummary = useQuery(
    api.resourceReactions.getSummary,
    live && resourceId ? { resourceId, userId: viewerUserId } : "skip",
  ) as { count: number; viewerLiked: boolean } | undefined;
  const [liked, setLiked] = useState(initialLiked);
  const [burstKey, setBurstKey] = useState(0);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const [override, setOverride] = useState<{
    count: number;
    liked: boolean;
  } | null>(null);
  const initialCount = useMemo(() => parseCompactNumber(initialLabel), [initialLabel]);
  const liveLiked = override?.liked ?? liveSummary?.viewerLiked ?? liked;
  const count =
    override?.count ??
    liveSummary?.count ??
    (initialCount === null ? null : initialCount + Number(liked) - Number(initialLiked));
  const showBurst = burstKey > 0 && liveLiked;
  const label =
    count === null
      ? initialLabel
      : formatCompactNumber(count);

  async function handleClick() {
    if (pendingRef.current) return;

    const nextLiked = !liveLiked;
    const nextCount =
      count === null ? null : Math.max(0, count + (nextLiked ? 1 : -1));

    if (nextLiked) {
      setBurstKey((key) => key + 1);
    }

    setLiked(nextLiked);
    if (nextCount !== null) {
      setOverride({ count: nextCount, liked: nextLiked });
    }

    if (!resourceId) return;

    pendingRef.current = true;
    setPending(true);

    try {
      const response = await clientRateLimitedFetch(
        commentId ? "/api/student/comment-reactions" : "/api/student/resource-reactions",
        {
          body: JSON.stringify({ liked: nextLiked, resourceId, commentId }),
          keepalive: true,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        },
        {
          key: `resource-reaction:${commentId ?? resourceId}`,
          limit: 12,
          minIntervalMs: 350,
          windowMs: 30_000,
        },
      );
      const payload = (await response.json().catch(() => null)) as {
        count?: number;
        liked?: boolean;
      } | null;

      if (!response.ok || typeof payload?.count !== "number") {
        throw new Error("Could not update reaction.");
      }

      setLiked(payload.liked ?? nextLiked);
      setOverride({ count: payload.count, liked: payload.liked ?? nextLiked });
      onChange?.(payload.liked ?? nextLiked, formatCompactNumber(payload.count));
    } catch {
      setLiked(liveLiked);
      if (count !== null) {
        setOverride({ count, liked: liveLiked });
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  const Icon = icon === "thumbs-up" ? ThumbsUp : Heart;
  return (
    <button
      type="button"
      aria-label={liveLiked ? "Unlike resource" : ariaLabel}
      aria-pressed={liveLiked}
      disabled={pending}
      onClick={handleClick}
      className={`${className} relative overflow-visible ${
        liveLiked ? "text-rose-500 hover:text-rose-500 dark:text-rose-300 dark:hover:text-rose-300" : ""
      }`}
    >
      <span className="relative inline-flex h-5 w-5 items-center justify-center">
        {showBurst ? (
          <span
            key={burstKey}
            className="pointer-events-none absolute inset-0"
            onAnimationEnd={() => setBurstKey(0)}
          >
            <span className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 animate-[ping_420ms_ease-out_1] rounded-full bg-rose-400/20 [animation-fill-mode:forwards]" />
            {["-top-1 left-1/2", "left-0 top-1", "right-0 top-1", "bottom-0 left-1"].map(
              (position) => (
                <span
                  key={position}
                  className={`absolute h-1 w-1 animate-[ping_420ms_ease-out_1] rounded-full bg-rose-400 [animation-fill-mode:forwards] ${position}`}
                />
              ),
            )}
          </span>
        ) : null}
        <Icon
          className={`${iconClassName} relative shrink-0 transition duration-200 ${
            liveLiked ? "scale-125 fill-current" : "group-hover:scale-110"
          }`}
          strokeWidth={liveLiked ? 2.6 : 2}
        />
      </span>
      {showLabel && label && (count ?? parseCompactNumber(label) ?? 0) > 0 ? <span className={labelClassName}>{label}</span> : null}
    </button>
  );
}
