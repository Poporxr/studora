"use client";

import Link from "next/link";
import { MessageCircle, Smartphone } from "lucide-react";
import { useStudentChats } from "../_components/student-chats-provider";
import { StudentAccountMenuTrigger } from "../_components/student-account-drawer";

export function StudentChatsClient({
  androidUrl,
  iosUrl,
}: {
  androidUrl?: string;
  iosUrl?: string;
}) {
  const { summary, loading, error, refresh } = useStudentChats();
  return (
    <section className="mx-auto max-w-xl space-y-6 py-3">
      <header className="flex items-center gap-3">
        <StudentAccountMenuTrigger size={36} />
        <div>
          <h1 className="text-2xl font-bold">Chats</h1>
          <p className="mt-1 text-sm text-[var(--student-text-muted)]">
            Your conversations, with you on mobile.
          </p>
        </div>
      </header>
      <div className="rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] p-5">
        <Smartphone className="mb-4 h-8 w-8" />
        <h2 className="text-lg font-bold">Chat in the Studora mobile app</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--student-text-muted)]">
          Download the app and sign in with the same account to read and send
          messages. Your unread counts appear here on the web.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {androidUrl && (
            <a
              href={androidUrl}
              className="rounded-full bg-[var(--student-text)] px-5 py-3 text-sm font-semibold text-[var(--student-surface)]"
            >
              Download for Android
            </a>
          )}
          {iosUrl && (
            <a
              href={iosUrl}
              className="rounded-full border border-[var(--student-border)] px-5 py-3 text-sm font-semibold"
            >
              Download for iOS
            </a>
          )}
          {!androidUrl && !iosUrl && (
            <p className="text-sm text-[var(--student-text-muted)]">
              App download links are not available here yet.{" "}
              <Link href="/contact" className="font-semibold underline">
                Contact Studora for app access
              </Link>
              .
            </p>
          )}
        </div>
      </div>
      <section
        aria-label="Chat summary"
        aria-busy={loading}
        className="rounded-2xl border border-[var(--student-border)] p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-bold">
            <MessageCircle size={18} />
            Your inbox
          </h2>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="text-sm font-semibold underline disabled:opacity-50"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-4 text-sm text-red-600 dark:text-red-400"
          >
            {error}
          </p>
        ) : summary ? (
          <>
            <dl className="mt-5 grid grid-cols-2 gap-3">
              <div>
                <dt className="text-xs text-[var(--student-text-muted)]">
                  Unread chats
                </dt>
                <dd className="mt-1 text-2xl font-bold">
                  {summary.unreadChats.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--student-text-muted)]">
                  Conversations
                </dt>
                <dd className="mt-1 text-2xl font-bold">
                  {summary.totalChats.toLocaleString()}
                </dd>
              </div>
            </dl>
            <p className="mt-5 text-sm text-[var(--student-text-muted)]">
              {summary.totalChats === 0
                ? "No conversations yet. Start your first chat in the mobile app."
                : summary.unreadChats === 0
                  ? "You’re all caught up. Continue your conversations in the app."
                  : "You have messages waiting. Open the mobile app to read them."}
            </p>
          </>
        ) : (
          <p
            role="status"
            className="mt-4 text-sm text-[var(--student-text-muted)]"
          >
            Loading your chat counts…
          </p>
        )}
      </section>
    </section>
  );
}
