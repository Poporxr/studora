"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Bell, CheckCheck, FileText, ShieldAlert, Sparkles, Users, X } from "lucide-react";

type AdminNotification = {
  id: string;
  title: string;
  body: string;
  time: string;
  category: string;
  unread?: boolean;
};

const ADMIN_NOTIFICATIONS_PANEL_ID = "admin-notifications-panel";

const notifications: AdminNotification[] = [
  {
    id: "submission-review",
    title: "12 new submissions need review",
    body: "Fresh academic uploads are waiting in the moderation queue.",
    time: "8m ago",
    category: "Submissions",
    unread: true,
  },
  {
    id: "user-join",
    title: "New users joined this morning",
    body: "Seven student accounts and one lecturer account were created.",
    time: "Today",
    category: "Users",
    unread: true,
  },
  {
    id: "policy-flag",
    title: "One resource was flagged by moderation",
    body: "A newly uploaded document needs a manual policy check.",
    time: "Today",
    category: "Safety",
  },
  {
    id: "feature-rollout",
    title: "Blog publishing workflow is now live",
    body: "Admins can draft, review, and publish new student-facing updates.",
    time: "Yesterday",
    category: "Product",
  },
];

type AdminNotificationsContextValue = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  unreadCount: number;
};

const AdminNotificationsContext =
  createContext<AdminNotificationsContextValue | null>(null);

function useAdminNotifications() {
  const value = useContext(AdminNotificationsContext);

  if (!value) {
    throw new Error(
      "Admin notifications components must be used within AdminNotificationsProvider.",
    );
  }

  return value;
}

function categoryIcon(category: string) {
  switch (category) {
    case "Submissions":
      return FileText;
    case "Users":
      return Users;
    case "Safety":
      return ShieldAlert;
    default:
      return Sparkles;
  }
}

export function AdminNotificationsProvider({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [isOpen, setIsOpen] = useState(false);
  const unreadCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [],
  );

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
    <AdminNotificationsContext.Provider
      value={{
        isOpen,
        open: () => setIsOpen(true),
        close: () => setIsOpen(false),
        unreadCount,
      }}
    >
      {children}
    </AdminNotificationsContext.Provider>
  );
}

type AdminNotificationsTriggerProps = {
  className: string;
  iconClassName: string;
  dotClassName: string;
  srLabel?: string;
};

export function AdminNotificationsTrigger({
  className,
  iconClassName,
  dotClassName,
  srLabel = "Open notifications",
}: AdminNotificationsTriggerProps) {
  const { open, unreadCount } = useAdminNotifications();

  return (
    <button
      type="button"
      onClick={open}
      aria-label={srLabel}
      aria-haspopup="dialog"
      aria-controls={ADMIN_NOTIFICATIONS_PANEL_ID}
      className={className}
    >
      <Bell className={iconClassName} strokeWidth={2} />
      {unreadCount > 0 ? <span className={dotClassName} /> : null}
    </button>
  );
}

export function AdminNotificationsPanel() {
  const { isOpen, close, unreadCount } = useAdminNotifications();

  return (
    <div
      className={`fixed inset-0 z-[90] ${isOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        aria-label="Close notifications"
        onClick={close}
        className={`absolute inset-0 bg-slate-950/40 backdrop-blur-sm transition duration-200 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        id={ADMIN_NOTIFICATIONS_PANEL_ID}
        role="dialog"
        aria-modal="true"
        aria-label="Admin notifications"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[380px] flex-col border-l border-[#1a2640] bg-[#0b1120] shadow-[-20px_0_60px_rgba(0,0,0,0.36)] transition-transform duration-200 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#1a2640] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-100">
              Notifications
            </h2>
            {unreadCount > 0 ? (
              <span className="rounded-full border border-[#26314f] bg-[#10172a] px-2 py-0.5 text-[11px] font-medium text-slate-400">
                {unreadCount}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={close}
            aria-label="Close notifications"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-[#10172a] hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <X className="h-4.5 w-4.5" strokeWidth={2} />
          </button>
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-3 py-3">
          <div className="space-y-1.5">
            {notifications.map((notification) => {
              const Icon = categoryIcon(notification.category);

              return (
                <article
                  key={notification.id}
                  className="rounded-xl border border-[#1a2640] bg-[#0f1629] px-3 py-3 transition hover:border-indigo-500/20 hover:bg-[#10172a]"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#26314f] bg-[#0b1120] text-slate-300">
                      <Icon className="h-4 w-4" strokeWidth={2} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-[13px] font-medium leading-5 text-slate-100">
                              {notification.title}
                            </h3>
                            {notification.unread ? (
                              <span className="h-2 w-2 rounded-full bg-indigo-400" />
                            ) : null}
                          </div>
                          <p className="mt-1 rounded-full text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                            {notification.category}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-500">
                          {notification.time}
                        </span>
                      </div>

                      <p className="mt-2 text-[12px] leading-5 text-slate-400">
                        {notification.body}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[#1a2640] px-4 py-3">
          <button
            type="button"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#26314f] bg-[#10172a] px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-indigo-500/20 hover:bg-[#131d34] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <CheckCheck className="h-4 w-4" strokeWidth={2} />
            Mark all as read
          </button>
        </div>
      </aside>
    </div>
  );
}
