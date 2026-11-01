"use client";

import Image from "next/image";
import { Star, UserRound } from "lucide-react";
import { useState } from "react";

export function StudentAvatar({
  imageUrl,
  initials,
  name,
  size = 40,
  subscriptionBadge = false,
  guest = false,
}: {
  imageUrl?: string | null;
  initials: string;
  name: string;
  size?: number;
  subscriptionBadge?: boolean;
  guest?: boolean;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const ring = subscriptionBadge
    ? Math.max(size < 28 ? 1 : 2, Math.round(size * 0.055))
    : 0;
  const seal = Math.max(size < 28 ? 10 : 16, Math.round(size * 0.34));
  return (
    <span
      className="relative inline-flex shrink-0 align-middle"
      style={{ width: size, height: size }}
    >
      <span
        className="flex h-full w-full items-center justify-center rounded-full"
        style={{
          padding: ring,
          background: subscriptionBadge
            ? "linear-gradient(135deg,#14B8A6,#8B5CF6,#F59E0B)"
            : undefined,
        }}
      >
        <span className="h-full w-full rounded-full bg-[var(--student-surface,#fff)]">
          <span
            className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[var(--student-accent-soft,#eef2ff)] font-bold text-[var(--student-accent,#6366f1)]"
            style={{ fontSize: Math.max(10, Math.round(size * 0.3)) }}
          >
            {imageUrl && failedImage !== imageUrl ? (
              <Image
                src={imageUrl}
                alt={`${name} profile image`}
                width={size}
                height={size}
                unoptimized
                onError={() => setFailedImage(imageUrl)}
                className="h-full w-full object-cover"
              />
            ) : guest ? (
              <UserRound aria-hidden="true" size={Math.round(size * 0.52)} strokeWidth={1.8} />
            ) : (
              <span aria-label={`${name} profile image`}>{initials}</span>
            )}
          </span>
        </span>
      </span>
      {subscriptionBadge ? (
        <span
          title="Pro subscriber"
          aria-label="Pro subscriber"
          className="absolute flex items-center justify-center rounded-full border-2 border-[var(--student-app-bg,#fff)]"
          style={{
            width: seal,
            height: seal,
            right: -Math.round(size * 0.04),
            bottom: -Math.round(size * 0.04),
            background: "linear-gradient(135deg,#FDE68A,#F59E0B,#EC4899)",
          }}
        >
          <Star
            size={Math.round(seal * 0.56)}
            fill="white"
            color="#111827"
            strokeWidth={2.6}
          />
        </span>
      ) : null}
    </span>
  );
}
