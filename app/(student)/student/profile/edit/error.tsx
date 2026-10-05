"use client";

import Link from "next/link";

export default function ProfileEditorError({ reset }: { reset: () => void }) {
  return (
    <section className="mx-auto max-w-xl space-y-4 p-5">
      <h1 className="text-xl font-bold">Could not load your profile</h1>
      <p role="alert" className="text-sm text-[var(--student-text-muted)]">
        Please check your connection and try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-full bg-[var(--student-text)] px-5 py-3 text-sm font-semibold text-[var(--student-surface)]"
      >
        Try again
      </button>
      <Link
        href="/student/profile"
        className="ml-4 text-sm font-semibold underline"
      >
        Back to profile
      </Link>
    </section>
  );
}
