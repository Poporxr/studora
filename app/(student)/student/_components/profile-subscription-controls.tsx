"use client";

import { useState } from "react";

import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

export function ProfileSubscriptionControls({
  initialSubscribed,
  userId,
}: {
  initialSubscribed: boolean;
  userId: string;
}) {
  const [subscribed, setSubscribed] = useState(initialSubscribed);
  const [pending, setPending] = useState(false);

  async function toggleSubscription() {
    if (pending) return;

    const previousSubscribed = subscribed;
    setSubscribed(!previousSubscribed);
    setPending(true);

    try {
      const response = await clientRateLimitedFetch(
        `/api/student/users/${userId}/subscription`,
        { method: "POST" },
        { key: `student-subscription:${userId}`, limit: 8, minIntervalMs: 300, windowMs: 30_000 },
      );
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        subscribed?: boolean;
        subscriberCount?: number;
      } | null;

      if (!response.ok || typeof payload?.subscribed !== "boolean") {
        throw new Error(payload?.error ?? "Could not update subscription.");
      }

      setSubscribed(payload.subscribed);
    } catch {
      setSubscribed(previousSubscribed);
    } finally {
      setPending(false);
    }
  }

  return (
      <button
        type="button"
        onClick={toggleSubscription}
        disabled={pending}
        className={`h-9 rounded-[10px] px-5 text-[13px] font-bold transition disabled:cursor-wait disabled:opacity-60 ${
          subscribed
            ? "border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] hover:bg-[var(--student-surface-alt)]"
            : "bg-slate-950 text-white hover:opacity-90 dark:bg-white dark:text-slate-950"
        }`}
      >
        {subscribed ? "Subscribed" : "Subscribe"}
      </button>
  );
}
