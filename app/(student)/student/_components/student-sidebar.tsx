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
    <p className="hidden px-2 pb-1.5 pt-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-slate-400 lg:block dark:text-slate-600">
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
      className={`group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-[13.5px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 ${
        active
          ? "bg-slate-950 text-white shadow-[0_2px_8px_rgba(15,23,42,0.18)] dark:bg-white dark:text-slate-950"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
      }`}
    >
      <span className="relative flex shrink-0 items-center justify-center">
        <Icon
          className={`h-[18px] w-[18px] transition-all duration-150 ${
            active
              ? "fill-current text-white dark:text-slate-950"
              : "fill-none text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
          }`}
          strokeWidth={active ? 2.8 : 2.2}
        />
        {item.showIndicator && !active ? (
          <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-red-400" />
        ) : null}
      </span>
      <span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
        {label}
      </span>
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
      className="group flex min-h-[40px] w-full flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-left text-[13.5px] font-bold text-slate-500 transition-all duration-150 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 dark:focus-visible:ring-white/20 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3"
    >
      <span className="relative flex shrink-0 items-center justify-center">
        <Bell
          className="h-[18px] w-[18px] fill-none text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
          strokeWidth={2.2}
        />
        {unreadCount > 0 ? (
          <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-red-400" />
        ) : null}
      </span>
      <span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
        Notifications
      </span>
      {unreadCount > 0 ? (
        <span className="hidden rounded-full bg-slate-950 px-1.5 py-0.5 text-[10px] font-black text-white dark:bg-white dark:text-slate-950 lg:block">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </button>
  );
}

const sidebarNavGroups = [
  {
    label: "Overview",
    items: studentNavItems.filter((item) =>
      ["/student/home", "/student/bookmarks", "/student/clipped"].includes(item.href),
    ),
  },
  {
    label: "Study",
    items: studentNavItems.filter((item) =>
      ["/student/courses", "/student/resources", "/student/tools"].includes(item.href),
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
    <aside className="hidden h-full w-[80px] shrink-0 flex-col border-r border-slate-200/80 bg-[#f5f5f5] text-slate-950 md:flex lg:w-[248px] dark:border-white/[0.06] dark:bg-[#0d0d0d] dark:text-white">

      {/* Logo */}
      <div className="flex h-[56px] shrink-0 items-center justify-center border-b border-slate-200/80 px-3 dark:border-white/[0.06] lg:justify-start lg:px-4">
        <Link
          href="/student/home"
          className="flex min-w-0 items-center justify-center gap-2 lg:justify-start"
          title="Studora home"
        >
          <StudoraLogo
            compact
            symbolOnly
            className="h-8 w-8 text-slate-950 lg:hidden dark:text-white"
          />
          <StudoraLogo
            compact
            className="hidden h-7 w-auto text-slate-950 lg:block dark:text-white"
          />
        </Link>
      </div>

      {/* Nav */}
      <nav className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-2.5 pb-3 pt-3 lg:px-3">
        {sidebarNavGroups.map((group, index) => (
          <div key={group.label} className={index === 0 ? "" : "mt-1 lg:mt-3"}>
            <SectionLabel>{group.label}</SectionLabel>

            <div className="space-y-0.5">
              {group.items.map((item) => (
                <StudentNavLink key={item.href} item={item} pathname={pathname} />
              ))}

              {group.extraItems?.includes("blog") ? (
                <Link
                  href="/student/blog"
                  title="Blog"
                  aria-current={blogActive ? "page" : undefined}
                  className={`group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-[13.5px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 ${
                    blogActive
                      ? "bg-slate-950 text-white shadow-[0_2px_8px_rgba(15,23,42,0.18)] dark:bg-white dark:text-slate-950"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
                  }`}
                >
                  <span className="relative flex shrink-0 items-center justify-center">
                    <Newspaper
                      className={`h-[18px] w-[18px] transition-all duration-150 ${
                        blogActive
                          ? "fill-current text-white dark:text-slate-950"
                          : "fill-none text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300"
                      }`}
                      strokeWidth={blogActive ? 2.8 : 2.2}
                    />
                  </span>
                  <span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
                    Blog
                  </span>
                </Link>
              ) : null}
            </div>
          </div>
        ))}

        <div className="mt-1 lg:mt-3">
          <SectionLabel>Updates</SectionLabel>
          <SidebarNotificationsButton />
        </div>
      </nav>

      {/* Log out */}
      <div className="shrink-0 border-t border-slate-200/80 px-2.5 py-2.5 dark:border-white/[0.06] lg:px-3">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          aria-busy={isSigningOut}
          title={isSigningOut ? "Signing out" : "Log out"}
          className="group flex min-h-[40px] w-full flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-left text-[13.5px] font-bold text-red-400 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-red-500/10 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3"
        >
          {isSigningOut ? (
            <Spinner className="h-[18px] w-[18px] shrink-0 text-red-400" />
          ) : (
            <LogOut
              className="h-[18px] w-[18px] shrink-0 fill-none text-red-400"
              strokeWidth={2.2}
            />
          )}
          <span className="max-w-full truncate text-[9.5px] leading-none lg:flex-1 lg:text-[13.5px] lg:leading-normal">
            {isSigningOut ? "Signing out..." : "Log out"}
          </span>
        </button>
      </div>
    </aside>
  );
}
