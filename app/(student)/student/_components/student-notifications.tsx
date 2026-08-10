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
import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronDown,
  ExternalLink,
  Inbox,
  MoreHorizontal,
  Trash2,
  X,
} from "lucide-react";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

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

function sanitizeNotificationActionUrl(actionUrl?: string) {
  if (!actionUrl || actionUrl.startsWith("/student/updates")) {
    return undefined;
  }

  return actionUrl;
}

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
    id: "sage",
    title: "Sage has a focused revision mode",
    body: "Ask Sage for a concise revision pass when you need faster summaries.",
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
  deleteNotification: (notificationId: string) => void;
  markAllAsRead: () => void;
  markNotificationAsRead: (notificationId: string) => void;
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
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<
    Set<string>
  >(() => new Set());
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
  const markLiveNotificationRead = useMutation(api.notifications.markAsRead);
  const removeLiveNotification = useMutation(api.notifications.remove);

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
        actionUrl: sanitizeNotificationActionUrl(actionUrl),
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

  const markNotificationAsRead = useCallback(
    (notificationId: string) => {
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? { ...notification, unread: false }
            : notification,
        ),
      );

      if (liveNotifications?.some((notification) => notification._id === notificationId)) {
        void markLiveNotificationRead({
          notificationId: notificationId as Id<"liveNotifications">,
          userId,
        }).catch(() => {
          // Local read state should still update if the live service is behind.
        });
      }
    },
    [liveNotifications, markLiveNotificationRead, userId],
  );

  const deleteNotification = useCallback(
    (notificationId: string) => {
      setDismissedNotificationIds((current) => {
        const next = new Set(current);
        next.add(notificationId);
        return next;
      });
      setNotifications((current) =>
        current.filter((notification) => notification.id !== notificationId),
      );

      if (liveNotifications) {
        void removeLiveNotification({
          notificationId: notificationId as Id<"liveNotifications">,
          userId,
        });
      }
    },
    [liveNotifications, removeLiveNotification, userId],
  );

  const visibleNotifications = useMemo(() => {
    if (!liveNotifications) {
      return notifications.filter(
        (notification) => !dismissedNotificationIds.has(notification.id),
      );
    }

    return liveNotifications
      .filter((notification) => !dismissedNotificationIds.has(notification._id))
      .map((notification): StudentNotification => ({
        actionUrl: sanitizeNotificationActionUrl(notification.actionUrl),
        body: notification.body,
        category: notification.type.toLowerCase(),
        id: notification._id,
        time: formatNotificationTime(notification.createdAt),
        title: notification.title,
        unread: !notification.readAt,
      }));
  }, [dismissedNotificationIds, liveNotifications, notifications]);

  const value = useMemo(
    () => ({
      isOpen,
      open,
      close,
      notifications: visibleNotifications,
      addNotification,
      deleteNotification,
      markAllAsRead,
      markNotificationAsRead,
      unreadCount: visibleNotifications.filter((item) => item.unread).length,
    }),
    [
      addNotification,
      close,
      deleteNotification,
      isOpen,
      markAllAsRead,
      markNotificationAsRead,
      visibleNotifications,
      open,
    ],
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
  const {
    isOpen,
    close,
    deleteNotification,
    markAllAsRead,
    markNotificationAsRead,
    notifications,
    unreadCount,
  } = useStudentNotifications();
  const [expandedNotificationId, setExpandedNotificationId] = useState<
    string | null
  >(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const hasNotifications = notifications.length > 0;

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
        className={`absolute inset-y-0 right-0 flex w-full max-w-[430px] flex-col bg-[var(--student-shell-strong)] shadow-[-20px_0_60px_rgba(15,23,42,0.12)] transition-transform duration-200 ease-out dark:shadow-[-20px_0_60px_rgba(0,0,0,0.28)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="px-4 pb-4 pt-4 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
                  <BellRing className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--student-text-soft)]">
                    Activity inbox
                  </p>
                  <h2 className="truncate text-[17px] font-semibold text-[var(--student-text)]">
                    Notifications
                  </h2>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={close}
              aria-label="Close notifications"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--student-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--student-text-muted)] shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--student-text)] opacity-70" />
              <span className="font-semibold text-[var(--student-text)]">
                {unreadCount}
              </span>
              unread
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--student-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--student-text-muted)] shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--student-text-soft)]" />
              <span className="font-semibold text-[var(--student-text)]">
                {notifications.length}
              </span>
              total
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-4">
          {hasNotifications ? (
            <div className="space-y-2">
              {notifications.map((notification) => {
                const isExpanded = expandedNotificationId === notification.id;
                const preview =
                  notification.body && notification.body.length > 92
                    ? `${notification.body.slice(0, 92)}...`
                    : notification.body;

                return (
                  <article
                    key={notification.id}
                    className="group relative rounded-2xl border border-black/5 bg-[var(--student-surface-alt)] shadow-[0_10px_30px_rgba(15,23,42,0.045)] transition hover:-translate-y-px hover:shadow-[0_16px_38px_rgba(15,23,42,0.07)] dark:border-white/8"
                  >
                    <div className="flex items-start gap-2 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationAsRead(notification.id);
                          setExpandedNotificationId((current) =>
                            current === notification.id
                              ? null
                              : notification.id,
                          );
                          setOpenMenuId(null);
                        }}
                        aria-expanded={isExpanded}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
                      >
                        <span
                          className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            notification.unread
                              ? "bg-[var(--student-shell)] text-[var(--student-text)]"
                              : "bg-[var(--student-shell)] text-[var(--student-text-soft)]"
                          }`}
                        >
                          <Bell className="h-3.5 w-3.5" strokeWidth={2} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-[13px] font-semibold leading-5 text-[var(--student-text)]">
                              {notification.title}
                            </span>
                            {notification.unread ? (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--student-text)] opacity-70" />
                            ) : null}
                          </span>
                          <span className="mt-0.5 flex min-w-0 items-center gap-2 text-[11px] text-[var(--student-text-soft)]">
                            <span className="truncate capitalize">
                              {notification.category}
                            </span>
                            <span aria-hidden="true">/</span>
                            <span className="shrink-0">{notification.time}</span>
                          </span>
                          {!isExpanded && preview ? (
                            <span className="mt-1 block truncate text-[12px] leading-5 text-[var(--student-text-muted)]">
                              {preview}
                            </span>
                          ) : null}
                        </span>

                        <ChevronDown
                          className={`mt-1 h-4 w-4 shrink-0 text-[var(--student-text-soft)] transition ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                          strokeWidth={2}
                        />
                      </button>

                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setOpenMenuId((current) =>
                              current === notification.id
                                ? null
                                : notification.id,
                            );
                          }}
                          aria-label={`More actions for ${notification.title}`}
                          aria-expanded={openMenuId === notification.id}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--student-text-soft)] transition hover:bg-[var(--student-shell)] hover:text-[var(--student-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
                        >
                          <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
                        </button>

                        {openMenuId === notification.id ? (
                          <div className="absolute right-0 top-9 z-10 w-40 overflow-hidden rounded-xl bg-[var(--student-surface)] p-1 shadow-[0_18px_50px_rgba(15,23,42,0.16)]">
                            <button
                              type="button"
                              onClick={() => {
                                deleteNotification(notification.id);
                                setOpenMenuId(null);
                                setExpandedNotificationId((current) =>
                                  current === notification.id ? null : current,
                                );
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 dark:hover:bg-red-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                              Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {isExpanded ? (
                      <div className="px-3 pb-3 pt-1">
                        {notification.body ? (
                          <p className="text-[12px] leading-5 text-[var(--student-text-muted)]">
                            {notification.body}
                          </p>
                        ) : (
                          <p className="text-[12px] leading-5 text-[var(--student-text-muted)]">
                            No additional details for this notification.
                          </p>
                        )}

                        {notification.actionUrl ? (
                          <Link
                            href={notification.actionUrl}
                            onClick={() => {
                              markNotificationAsRead(notification.id);
                              close();
                            }}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[var(--student-shell)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
                          >
                            Open update
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              strokeWidth={2}
                            />
                          </Link>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-[360px] items-center justify-center px-3">
              <div className="max-w-[280px] text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--student-surface)] text-[var(--student-text-soft)] shadow-[0_12px_32px_rgba(15,23,42,0.06)]">
                  <Inbox className="h-5 w-5" strokeWidth={2} />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold text-[var(--student-text)]">
                  No notifications yet
                </h3>
                <p className="mt-1.5 text-[12px] leading-5 text-[var(--student-text-muted)]">
                  Course updates, replies, resource approvals, and study
                  activity will appear here.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3">
          <button
            type="button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--student-surface)] px-4 py-2.5 text-sm font-medium text-[var(--student-text-muted)] shadow-[0_10px_30px_rgba(15,23,42,0.05)] transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:bg-[var(--student-surface)]"
          >
            <CheckCheck className="h-4 w-4" strokeWidth={2} />
            Mark all as read
          </button>
        </div>
      </aside>
    </div>
  );
}
