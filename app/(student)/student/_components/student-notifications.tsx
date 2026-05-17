"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Bell, CheckCheck, ExternalLink, X } from "lucide-react";

import { api } from "@/convex/_generated/api";

export type StudentNotification = {
  id: string;
  title: string;
  body?: string;
  time: string;
  category: string;
  actionUrl?: string;
  unread?: boolean;
};

export type StudentNotificationInput = {
  title: string;
  body?: string;
  category?: string;
  actionUrl?: string;
  time?: string;
  unread?: boolean;
  openPanel?: boolean;
};

const NOTIFICATIONS_DIALOG_ID = "student-notifications-panel";

function formatNotificationTime(timestamp: number) {
  const diffMs = Date.now() - timestamp;
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  return new Date(timestamp).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });
}

const initialNotifications: StudentNotification[] = [
  {
    id: "timetable",
    title: "Mid-semester timetable is live",
    body: "Your 200 level exam schedule has been updated.",
    time: "2h ago",
    category: "Department",
    unread: true,
  },
  {
    id: "course-material",
    title: "New CMP 201 material uploaded",
    body: "Prof. A. Ibrahim added recursion drills and a binary tree exercise set.",
    time: "Today",
    category: "Course",
    unread: true,
  },
  {
    id: "streak",
    title: "Your 5-day study streak is active",
    body: "Keep your run going with one more session before midnight.",
    time: "Today",
    category: "Progress",
  },
  {
    id: "ai-tools",
    title: "AI note summarizer has a new prompt mode",
    body: "Use the concise revision preset for faster summaries.",
    time: "Yesterday",
    category: "Tools",
  },
];

type StudentNotificationsContextValue = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  notifications: StudentNotification[];
  addNotification: (input: StudentNotificationInput) => StudentNotification;
  markAllAsRead: () => void;
  unreadCount: number;
};

const StudentNotificationsContext =
  createContext<StudentNotificationsContextValue | null>(null);

export function useStudentNotifications() {
  const value = useContext(StudentNotificationsContext);

  if (!value) {
    throw new Error(
      "Student notifications components must be used within StudentNotificationsProvider.",
    );
  }

  return value;
}

export const useStudentInAppNotifications = useStudentNotifications;

export function StudentNotificationsProvider({
  children,
  userId,
}: Readonly<{
  children: ReactNode;
  userId: string;
}>) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] =
    useState<StudentNotification[]>(initialNotifications);
  const liveNotifications = useQuery(api.notifications.listByUser, {
    limit: 50,
    userId,
  }) as
    | {
        _id: string;
        actionUrl?: string;
        body?: string;
        createdAt: number;
        readAt?: number;
        title: string;
        type: string;
      }[]
    | undefined;
  const markLiveNotificationsRead = useMutation(api.notifications.markAllAsRead);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const addNotification = useCallback(
    ({
      title,
      body,
      category = "Update",
      actionUrl,
      time = "Just now",
      unread = true,
      openPanel = false,
    }: StudentNotificationInput) => {
      const notification: StudentNotification = {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title,
        body,
        category,
        actionUrl,
        time,
        unread,
      };

      setNotifications((current) => [notification, ...current]);

      if (openPanel) {
        setIsOpen(true);
      }

      return notification;
    },
    [],
  );

  const markAllAsRead = useCallback(() => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.unread ? { ...notification, unread: false } : notification,
      ),
    );
    void markLiveNotificationsRead({ userId });
  }, [markLiveNotificationsRead, userId]);

  const visibleNotifications = useMemo(() => {
    if (!liveNotifications) return notifications;

    return liveNotifications.map((notification): StudentNotification => ({
      actionUrl: notification.actionUrl,
      body: notification.body,
      category: notification.type.toLowerCase(),
      id: notification._id,
      time: formatNotificationTime(notification.createdAt),
      title: notification.title,
      unread: !notification.readAt,
    }));
  }, [liveNotifications, notifications]);

  const value = useMemo(
    () => ({
      isOpen,
      open,
      close,
      notifications: visibleNotifications,
      addNotification,
      markAllAsRead,
      unreadCount: visibleNotifications.filter((item) => item.unread).length,
    }),
    [addNotification, close, isOpen, markAllAsRead, visibleNotifications, open],
  );

  return (
    <StudentNotificationsContext.Provider value={value}>
      {children}
    </StudentNotificationsContext.Provider>
  );
}

type StudentNotificationsTriggerProps = {
  className: string;
  iconClassName: string;
  dotClassName: string;
  srLabel?: string;
};

export function StudentNotificationsTrigger({
  className,
  iconClassName,
  dotClassName,
  srLabel = "Open notifications",
}: StudentNotificationsTriggerProps) {
  const { open, unreadCount } = useStudentNotifications();

  return (
    <button
      type="button"
      onClick={open}
      aria-label={srLabel}
      aria-haspopup="dialog"
      aria-controls={NOTIFICATIONS_DIALOG_ID}
      className={className}
    >
      <Bell className={iconClassName} strokeWidth={2} />
      {unreadCount > 0 ? <span className={dotClassName} /> : null}
    </button>
  );
}

export function StudentNotificationsPanel() {
  const { isOpen, close, markAllAsRead, notifications, unreadCount } =
    useStudentNotifications();

  return (
    <div
      className={`fixed inset-0 z-[90] ${isOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        aria-label="Close notifications"
        onClick={close}
        className={`absolute inset-0 bg-slate-950/28 backdrop-blur-sm transition duration-200 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        id={NOTIFICATIONS_DIALOG_ID}
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[360px] flex-col border-l border-[var(--student-border)] bg-[var(--student-shell-strong)] shadow-[-20px_0_60px_rgba(15,23,42,0.12)] transition-transform duration-200 ease-out dark:shadow-[-20px_0_60px_rgba(0,0,0,0.28)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--student-border)] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--student-text)]">
              Notifications
            </h2>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-[var(--student-surface-alt)] px-2 py-0.5 text-[11px] font-medium text-[var(--student-text-muted)]">
                {unreadCount}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={close}
            aria-label="Close notifications"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
          >
            <X className="h-4.5 w-4.5" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          <div className="space-y-1.5">
            {notifications.map((notification) => (
              <article
                key={notification.id}
                className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-3 transition hover:bg-[var(--student-surface-alt)]"
              >
                <div className="flex items-start gap-3">
                  <div className="pt-1">
                    {notification.unread ? (
                      <span className="block h-2 w-2 rounded-full bg-[var(--student-accent)]" />
                    ) : (
                      <span className="block h-2 w-2 rounded-full bg-[var(--student-text-soft)]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[13px] font-medium leading-5 text-[var(--student-text)]">
                        {notification.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-[var(--student-text-muted)]">
                        {notification.time}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-2">
                      <span className="rounded-full bg-[var(--student-surface-alt)] px-2 py-0.5 text-[10px] font-medium text-[var(--student-text-muted)]">
                        {notification.category}
                      </span>
                    </div>

                    {notification.body ? (
                      <p className="mt-1.5 text-[12px] leading-5 text-[var(--student-text-muted)]">
                        {notification.body}
                      </p>
                    ) : null}

                    {notification.actionUrl ? (
                      <Link
                        href={notification.actionUrl}
                        onClick={close}
                        className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
                      >
                        View
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="border-t border-[var(--student-border)] px-4 py-3">
          <button
            type="button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-2.5 text-sm font-medium text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:bg-[var(--student-surface)]"
          >
            <CheckCheck className="h-4 w-4" strokeWidth={2} />
            Mark all as read
          </button>
        </div>
      </aside>
    </div>
  );
}
