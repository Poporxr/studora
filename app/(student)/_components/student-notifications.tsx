"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { Bell, CheckCheck, X } from "lucide-react";

type StudentNotification = {
  id: string;
  title: string;
  body: string;
  time: string;
  category: string;
  unread?: boolean;
};

const NOTIFICATIONS_DIALOG_ID = "student-notifications-panel";

const notifications: StudentNotification[] = [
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
  unreadCount: number;
};

const StudentNotificationsContext =
  createContext<StudentNotificationsContextValue | null>(null);

function useStudentNotifications() {
  const value = useContext(StudentNotificationsContext);

  if (!value) {
    throw new Error(
      "Student notifications components must be used within StudentNotificationsProvider.",
    );
  }

  return value;
}

export function StudentNotificationsProvider({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [isOpen, setIsOpen] = useState(false);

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

  return (
    <StudentNotificationsContext.Provider
      value={{
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
        unreadCount: notifications.filter((item) => item.unread).length,
      }}
    >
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
  const { isOpen, close, unreadCount } = useStudentNotifications();

  return (
    <div
      className={`fixed inset-0 z-[90] ${isOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        aria-label="Close notifications"
        onClick={close}
        className={`absolute inset-0 bg-slate-950/35 backdrop-blur-sm transition duration-200 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        id={NOTIFICATIONS_DIALOG_ID}
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[360px] flex-col border-l border-slate-200 bg-white shadow-[-20px_0_60px_rgba(15,23,42,0.16)] transition-transform duration-200 ease-out dark:border-white/10 dark:bg-[#0b1020] dark:shadow-[-24px_0_70px_rgba(0,0,0,0.35)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-white/10">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Notifications
            </h2>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                {unreadCount}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={close}
            aria-label="Close notifications"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4.5 w-4.5" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          <div className="space-y-1.5">
            {notifications.map((notification) => (
              <article
                key={notification.id}
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.05]"
              >
                <div className="flex items-start gap-3">
                  <div className="pt-1">
                    {notification.unread ? (
                      <span className="block h-2 w-2 rounded-full bg-violet-500" />
                    ) : (
                      <span className="block h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[13px] font-medium leading-5 text-slate-900 dark:text-white">
                        {notification.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        {notification.time}
                      </span>
                    </div>

                    <p className="mt-1 text-[12px] leading-5 text-slate-500 dark:text-slate-400">
                      {notification.body}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200 px-4 py-3 dark:border-white/10">
          <button
            type="button"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/[0.06]"
          >
            <CheckCheck className="h-4 w-4" strokeWidth={2} />
            Mark all as read
          </button>
        </div>
      </aside>
    </div>
  );
}