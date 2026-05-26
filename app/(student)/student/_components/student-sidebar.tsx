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
    <p className="hidden px-2 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-zinc-500 lg:block">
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
      className={`group flex min-h-11 flex-col items-center justify-center gap-1 rounded-[8px] px-2 py-2 text-[15px] font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 lg:flex-row lg:justify-start lg:gap-3 ${
        active
          ? "bg-white/10 text-white"
          : "text-zinc-300 hover:bg-white/7 hover:text-white"
      }`}
    >
      <span className="relative flex shrink-0 items-center justify-center">
        <Icon
          className={`h-5 w-5 ${active ? "fill-current text-white" : "fill-none text-zinc-400 group-hover:text-white"}`}
          strokeWidth={3}
        />

        {item.showIndicator && !active ? (
          <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
        ) : null}
      </span>

      <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[15px] lg:leading-normal">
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
      className="group flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-[8px] px-2 py-2 text-left text-[15px] font-black text-zinc-300 transition hover:bg-white/7 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 lg:flex-row lg:justify-start lg:gap-3"
    >
      <span className="relative flex shrink-0 items-center justify-center">
        <Bell className="h-5 w-5 fill-none text-zinc-400 group-hover:text-white" strokeWidth={3} />
        {unreadCount > 0 ? (
          <span className="absolute right-0 top-0 h-1.5 w-1.5 rounded-full bg-red-500" />
        ) : null}
      </span>

      <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[15px] lg:leading-normal">
        Notifications
      </span>

      {unreadCount > 0 ? (
        <span className="hidden rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-black lg:block">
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
      ["/student/home", "/student/bookmarks", "/student/settings/saved"].includes(
        item.href,
      ),
    ),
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
    <aside className="hidden h-full w-[96px] shrink-0 flex-col border-r border-white/10 bg-[#050505] text-white md:flex lg:w-[264px]">
      <div className="flex shrink-0 items-center justify-center gap-2.5 border-b border-white/10 px-3 py-4 lg:justify-start lg:px-4">
        <Link
          href="/student/home"
          className="flex min-w-0 items-center justify-center gap-2 lg:justify-start"
          title="Studora home"
        >
          <StudoraLogo
            compact
            symbolOnly
            className="h-9 w-9 text-white lg:hidden"
          />
          <StudoraLogo
            compact
            className="hidden h-8 w-auto text-white lg:block"
          />
        </Link>

        <span className="ml-auto hidden shrink-0 rounded-[5px] border border-white/10 bg-white/8 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-zinc-400 lg:inline-flex">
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
                  className={`group flex min-h-11 flex-col items-center justify-center gap-1 rounded-[8px] px-2 py-2 text-[15px] font-black transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 lg:flex-row lg:justify-start lg:gap-3 ${
                    blogActive
                      ? "bg-white/10 text-white"
                      : "text-zinc-300 hover:bg-white/7 hover:text-white"
                  }`}
                >
                  <span className="relative flex shrink-0 items-center justify-center">
                    <Newspaper
                      className={`h-5 w-5 ${blogActive ? "fill-current text-white" : "fill-none text-zinc-400 group-hover:text-white"}`}
                      strokeWidth={3}
                    />
                  </span>

                  <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[15px] lg:leading-normal">
                    Blog
                  </span>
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

      <div className="shrink-0 border-t border-white/10 px-3 py-2.5">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          aria-busy={isSigningOut}
          title={isSigningOut ? "Signing out" : "Log out"}
          className="group flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-[8px] px-2 py-2 text-left text-[15px] font-black text-red-400 transition hover:bg-red-500/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-75 lg:flex-row lg:justify-start lg:gap-3"
        >
          {isSigningOut ? (
            <Spinner className="h-[23px] w-[23px] shrink-0 text-red-400" />
          ) : (
            <LogOut className="h-5 w-5 shrink-0 fill-none text-red-400" strokeWidth={3} />
          )}

          <span className="max-w-full truncate text-[10px] leading-none lg:flex-1 lg:text-[15px] lg:leading-normal">
            {isSigningOut ? "Signing out..." : "Log out"}
          </span>
        </button>
      </div>
    </aside>
  );
}
