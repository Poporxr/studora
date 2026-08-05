"use client";

import { useState } from "react";
import Image from "next/image";

import { clientRateLimitedFetch } from "@/lib/client-rate-limit";

type PollOption = { id: string; text: string; voteCount: number };
type QuizOption = { id: string; text: string };

export function ProfileSocialPostBody({
  description,
  kind,
  mediaUrl,
  pollOptions: initialPollOptions,
  quizOptions,
  title,
  viewerPollVoteOptionId,
  viewerQuizAnswer,
  resourceId,
}: {
  description: string;
  kind: "TEXT" | "POLL" | "QUIZ";
  mediaUrl: string | null;
  pollOptions: PollOption[];
  quizOptions: QuizOption[];
  title: string;
  viewerPollVoteOptionId: string | null;
  viewerQuizAnswer: { correctOptionId: string | null; isCorrect: boolean; optionId: string } | null;
  resourceId: string;
}) {
  const [pollOptions, setPollOptions] = useState(initialPollOptions);
  const [selectedPollOptionId, setSelectedPollOptionId] = useState(viewerPollVoteOptionId);
  const [quizAnswer, setQuizAnswer] = useState(viewerQuizAnswer);
  const [error, setError] = useState<string | null>(null);

  async function vote(optionId: string) {
    if (selectedPollOptionId === optionId) return;
    setError(null);
    try {
      const response = await clientRateLimitedFetch("/api/student/feed/actions/poll-vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId, resourceId }),
      }, { key: `profile-poll:${resourceId}`, limit: 8, minIntervalMs: 250, windowMs: 30_000 });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        options?: PollOption[];
        viewerPollVoteOptionId?: string;
      } | null;
      if (!response.ok || !payload?.options) throw new Error(payload?.error ?? "Could not save your vote.");
      setPollOptions(payload.options);
      setSelectedPollOptionId(payload.viewerPollVoteOptionId ?? optionId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your vote.");
    }
  }

  async function answer(optionId: string) {
    if (quizAnswer) return;
    setError(null);
    try {
      const response = await clientRateLimitedFetch("/api/student/feed/actions/quiz-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId, resourceId }),
      }, { key: `profile-quiz:${resourceId}`, limit: 5, minIntervalMs: 250, windowMs: 30_000 });
      const payload = (await response.json().catch(() => null)) as {
        correctOptionId?: string | null;
        error?: string;
        isCorrect?: boolean;
        optionId?: string;
      } | null;
      if (!response.ok || !payload?.optionId || typeof payload.isCorrect !== "boolean") {
        throw new Error(payload?.error ?? "Could not save your answer.");
      }
      setQuizAnswer({ correctOptionId: payload.correctOptionId ?? null, isCorrect: payload.isCorrect, optionId: payload.optionId });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save your answer.");
    }
  }

  return (
    <div className="mt-2.5">
      {title && title !== "Untitled post" ? (
        <h2 className="text-[15px] font-extrabold leading-snug text-[var(--student-text)] sm:text-[17px]">{title}</h2>
      ) : null}
      {description ? <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-[1.65] text-[var(--student-text-muted)]">{description}</p> : null}
      {kind === "TEXT" && mediaUrl ? (
        <Image src={mediaUrl} alt="Post attachment" width={960} height={720} unoptimized className="mt-3 max-h-[430px] w-full rounded-[10px] border border-[var(--student-border)] object-cover" />
      ) : null}
      {kind === "POLL" ? (
        <div className="mt-3 space-y-2">
          {pollOptions.map((option) => {
            const totalVotes = pollOptions.reduce((total, item) => total + item.voteCount, 0);
            const percentage = totalVotes ? Math.round((option.voteCount / totalVotes) * 100) : 0;
            const selected = selectedPollOptionId === option.id;
            return (
              <button key={option.id} type="button" onClick={() => void vote(option.id)} className={`relative w-full overflow-hidden rounded-[10px] border px-3 py-2.5 text-left text-[13px] font-semibold transition ${selected ? "border-[var(--student-accent)] text-[var(--student-text)]" : "border-[var(--student-border)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"}`}>
                {selectedPollOptionId ? <span className="absolute inset-y-0 left-0 bg-[var(--student-accent-soft)]" style={{ width: `${percentage}%` }} /> : null}
                <span className="relative flex justify-between gap-3"><span>{option.text}</span>{selectedPollOptionId ? <span>{percentage}%</span> : null}</span>
              </button>
            );
          })}
        </div>
      ) : null}
      {kind === "QUIZ" ? (
        <div className="mt-3 space-y-2">
          {quizOptions.map((option) => {
            const chosen = quizAnswer?.optionId === option.id;
            const correct = quizAnswer?.correctOptionId === option.id;
            return <button key={option.id} type="button" disabled={Boolean(quizAnswer)} onClick={() => void answer(option.id)} className={`w-full rounded-[10px] border px-3 py-2.5 text-left text-[13px] font-semibold transition disabled:cursor-default ${correct ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : chosen ? "border-red-500 bg-red-500/10 text-red-700 dark:text-red-400" : "border-[var(--student-border)] text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]"}`}>{option.text}</button>;
          })}
          {quizAnswer ? <p className={`text-[12px] font-semibold ${quizAnswer.isCorrect ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{quizAnswer.isCorrect ? "Correct answer" : "Not quite"}</p> : null}
        </div>
      ) : null}
      {error ? <p className="mt-2 text-[12px] font-medium text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}
