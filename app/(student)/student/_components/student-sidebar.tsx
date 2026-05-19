"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Layers3, LogOut, Newspaper } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";
import type { StudentSession } from "../../student-shell-client";
import {
  isStudentNavItemActive,
  type StudentNavItem,
  studentNavItems,
} from "./student-nav-config";
import { useStudentNotifications } from "./student-notifications";
import { StudoraLogo } from "./studora-logo";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="hidden px-2 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--student-text-soft)] lg:block">
      {children}
    </p>
  );
}

function StudentNavLink({
  item,
  pathname,
}: {
  item: StudentNavItem;
  pathname: string;
}) {
  const isCoursesItem =
    item.href === "/student/courses" ||
    item.href === "/student/resources" ||
    item.label.toLowerCase() === "resources" ||
    item.label.toLowerCase() === "courses";

  const href = isCoursesItem ? "/student/courses" : item.href;
  const Icon = isCoursesItem ? Layers3 : item.icon;
  const label = isCoursesItem ? "Courses" : item.label;

  const active =
    isStudentNavItemActive(pathname, item) ||
    (isCoursesItem &&
      (pathname === "/student/courses" ||
        pathname.startsWith("/student/courses/") ||
        pathname === "/student/resources" ||
        pathname.startsWith("/student/resources/")));

  return (
    <Link
      href={href}
      title={label}
      aria-current={active ? "page" : undefined}
      className={`group flex flex-col items-center justify-center gap-1 rounded-[12px] px-1.5 py-2 text-[13px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] lg:flex-row lg:justify-start lg:gap-2.5 lg:px-2.5 ${
        active
          ? "bg-slate-100 text-slate-950 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.06)] dark:bg-white/8 dark:text-white dark:shadow-none"
          : "text-[var(--student-text-muted)] hover:bg-slate-100/80 hover:text-slate-950 dark:hover:bg-white/6 dark:hover:text-white"
      }`}
    >
      <span
        className={`relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] transition-all duration-200 ${
          active
            ? "bg-white text-slate-950 shadow-sm dark:bg-white/10 dark:text-white"
            : "bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] group-hover:bg-white/80 group-hover:text-slate-950 dark:group-hover:bg-white/7 dark:group-hover:text-white"
        }`}
      >
        <Icon
          size={14}
          strokeWidth={active ? 2.6 : 2}
          className={active ? "fill-current" : "fill-none"}
        />

        {item.showIndicator && !active ? (
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
        ) : null}
      </span>

      <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[13px] lg:leading-normal">
        {label}
      </span>

      {active ? (
        <span className="hidden h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--student-accent)] lg:block" />
      ) : null}
    </Link>
  );
}

function SidebarNotificationsButton() {
  const { open, unreadCount } = useStudentNotifications();

  return (
    <button
      type="button"
      onClick={open}
      title="Notifications"
      aria-haspopup="dialog"
      aria-controls="student-notifications-panel"
      className="group flex w-full flex-col items-center justify-center gap-1 rounded-[12px] px-1.5 py-2 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition-all duration-200 hover:bg-slate-100/80 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] lg:flex-row lg:justify-start lg:gap-2.5 lg:px-2.5 dark:hover:bg-white/6 dark:hover:text-white"
    >
      <span className="relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition-all duration-200 group-hover:bg-white/80 group-hover:text-slate-950 dark:group-hover:bg-white/7 dark:group-hover:text-white">
        <Bell size={14} strokeWidth={2} />
        {unreadCount > 0 ? (
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />
        ) : null}
      </span>

      <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[13px] lg:leading-normal">
        Notifications
      </span>

      {unreadCount > 0 ? (
        <span className="hidden rounded-full bg-[var(--student-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--student-accent)] lg:block">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </button>
  );
}

const sidebarNavGroups = [
  {
    label: "Overview",
    items: studentNavItems.filter((item) => item.href === "/student/home"),
  },
  {
    label: "Study",
    items: studentNavItems.filter((item) =>
      ["/student/courses", "/student/resources", "/student/tools"].includes(
        item.href,
      ),
    ),
  },
  {
    label: "Communication",
    items: studentNavItems.filter((item) => item.href === "/student/search"),
    extraItems: ["blog"] as const,
  },
  {
    label: "Account",
    items: studentNavItems.filter((item) => item.href === "/student/profile"),
  },
] satisfies Array<{
  label: string;
  items: StudentNavItem[];
  extraItems?: readonly ["blog"];
}>;

export function StudentSidebar({ user: _user }: { user: StudentSession }) {
  void _user;

  const { signOut } = useClerk();
  const { showToast } = useToast();
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const blogActive =
    pathname === "/student/blog" || pathname.startsWith("/student/blog/");

  const handleSignOut = async () => {
    if (isSigningOut) return;

    setIsSigningOut(true);

    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      setIsSigningOut(false);
      showToast({
        title: "Could not sign out",
        description: "Please check your connection and try again.",
        variant: "error",
      });
    }
  };

  return (
    <aside className="hidden h-full w-[96px] shrink-0 flex-col border-r border-[var(--student-border)] bg-[var(--student-surface)] md:flex lg:w-[264px]">
      <div className="flex shrink-0 items-center justify-center gap-2.5 border-b border-[var(--student-border)] px-3 py-4 lg:justify-start lg:px-4">
        <Link
          href="/student/home"
          className="flex min-w-0 items-center justify-center gap-2 lg:justify-start"
          title="Studora home"
        >
          <StudoraLogo
            compact
            symbolOnly
            className="h-9 w-9 text-[var(--student-text)] lg:hidden"
          />
          <StudoraLogo
            compact
            className="hidden h-8 w-auto text-[var(--student-text)] lg:block"
          />
        </Link>

        <span className="ml-auto hidden shrink-0 rounded-[5px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--student-text-muted)] lg:inline-flex">
          Student
        </span>
      </div>

      <nav className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-3 pb-3 pt-3">
        {sidebarNavGroups.map((group, index) => (
          <div key={group.label} className={index === 0 ? "" : "mt-2 lg:mt-3.5"}>
            <SectionLabel>{group.label}</SectionLabel>

            <div className="space-y-1">
              {group.items.map((item) => (
                <StudentNavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                />
              ))}

              {group.extraItems?.includes("blog") ? (
                <Link
                  href="/student/blog"
                  title="Blog"
                  aria-current={blogActive ? "page" : undefined}
                  className={`group flex flex-col items-center justify-center gap-1 rounded-[12px] px-1.5 py-2 text-[13px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] lg:flex-row lg:justify-start lg:gap-2.5 lg:px-2.5 ${
                    blogActive
                      ? "bg-slate-100 text-slate-950 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.06)] dark:bg-white/8 dark:text-white dark:shadow-none"
                      : "text-[var(--student-text-muted)] hover:bg-slate-100/80 hover:text-slate-950 dark:hover:bg-white/6 dark:hover:text-white"
                  }`}
                >
                  <span
                    className={`relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] transition-all duration-200 ${
                      blogActive
                        ? "bg-white text-slate-950 shadow-sm dark:bg-white/10 dark:text-white"
                        : "bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] group-hover:bg-white/80 group-hover:text-slate-950 dark:group-hover:bg-white/7 dark:group-hover:text-white"
                    }`}
                  >
                    <Newspaper
                      size={14}
                      strokeWidth={blogActive ? 2.6 : 2}
                      className={blogActive ? "fill-current" : "fill-none"}
                    />
                  </span>

                  <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[13px] lg:leading-normal">
                    Blog
                  </span>

                  {blogActive ? (
                    <span className="hidden h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--student-accent)] lg:block" />
                  ) : null}
                </Link>
              ) : null}
            </div>
          </div>
        ))}

        <div className="mt-2 lg:mt-3.5">
          <SectionLabel>Updates</SectionLabel>
          <SidebarNotificationsButton />
        </div>
      </nav>

      <div className="shrink-0 border-t border-[var(--student-border)] px-3 py-2.5">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          aria-busy={isSigningOut}
          title={isSigningOut ? "Signing out" : "Log out"}
          className="group flex w-full flex-col items-center justify-center gap-1 rounded-[10px] px-1.5 py-2 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-red-500/10 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-75 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-2.5 dark:hover:bg-red-500/12 dark:hover:text-red-400"
        >
          <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition group-hover:bg-red-500/12 group-hover:text-red-500 dark:group-hover:bg-red-500/14 dark:group-hover:text-red-400">
            {isSigningOut ? (
              <Spinner className="h-4 w-4 text-red-500" />
            ) : (
              <LogOut className="h-4 w-4" strokeWidth={2} />
            )}
          </span>

          <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[13px] lg:leading-normal">
            {isSigningOut ? "Signing out..." : "Log out"}
          </span>
        </button>
      </div>
    </aside>
  );
}
