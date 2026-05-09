"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers3, LogOut, Newspaper } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";
import type { StudentSession } from "../../student-shell-client";
import {
  isStudentNavItemActive,
  type StudentNavItem,
  studentNavItems,
} from "./student-nav-config";
import { StudoraLogo } from "./studora-logo";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-2 pb-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--student-text-soft)]">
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
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 ${
        active
          ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
          : "border-transparent text-[var(--student-text-muted)] hover:border-[var(--student-border)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
      }`}
    >
      <span
        className={`relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] border transition-all ${
          active
            ? "border-[var(--student-accent-border)] bg-[var(--student-surface)] text-[var(--student-accent)] shadow-sm"
            : "border-transparent bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] group-hover:border-[var(--student-border)] group-hover:text-[var(--student-text)]"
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

      <span className="flex-1 truncate">{label}</span>

      {active ? (
        <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--student-accent)]" />
      ) : null}
    </Link>
  );
}

const sidebarNavGroups = [
  {
    label: "Overview",
    items: studentNavItems.filter((item) => item.href === "/student/dashboard"),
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

export function StudentSidebar({ user }: { user: StudentSession }) {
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
    <aside className="hidden h-full w-[264px] shrink-0 flex-col border-r border-[var(--student-border)] bg-[var(--student-surface)] lg:flex">
      <div className="flex shrink-0 items-center gap-2.5 border-b border-[var(--student-border)] px-4 py-4">
        <Link
          href="/student/dashboard"
          className="flex min-w-0 items-center gap-2"
        >
          <StudoraLogo
            compact
            className="h-8 w-auto text-[var(--student-text)]"
          />
        </Link>

        <span className="ml-auto shrink-0 rounded-[5px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--student-text-muted)]">
          Student
        </span>
      </div>

      <nav className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-3 pb-3 pt-3">
        {sidebarNavGroups.map((group, index) => (
          <div key={group.label} className={index === 0 ? "" : "mt-3.5"}>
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
                  aria-current={blogActive ? "page" : undefined}
                  className={`group flex items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-[13px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 ${
                    blogActive
                      ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                      : "border-transparent text-[var(--student-text-muted)] hover:border-[var(--student-border)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                  }`}
                >
                  <span
                    className={`relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] border transition-all ${
                      blogActive
                        ? "border-[var(--student-accent-border)] bg-[var(--student-surface)] text-[var(--student-accent)] shadow-sm"
                        : "border-transparent bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] group-hover:border-[var(--student-border)] group-hover:text-[var(--student-text)]"
                    }`}
                  >
                    <Newspaper
                      size={14}
                      strokeWidth={blogActive ? 2.6 : 2}
                      className={blogActive ? "fill-current" : "fill-none"}
                    />
                  </span>

                  <span className="flex-1 truncate">Blog</span>

                  {blogActive ? (
                    <span className="h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--student-accent)]" />
                  ) : null}
                </Link>
              ) : null}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-[var(--student-border)] p-3">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          aria-busy={isSigningOut}
          className="group flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[13px] font-medium text-[var(--student-text-muted)] transition hover:bg-red-500/10 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-75 dark:hover:bg-red-500/12 dark:hover:text-red-400"
        >
          <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition group-hover:bg-red-500/12 group-hover:text-red-500 dark:group-hover:bg-red-500/14 dark:group-hover:text-red-400">
            {isSigningOut ? (
              <Spinner className="h-4 w-4 text-red-500" />
            ) : (
              <LogOut className="h-4 w-4" strokeWidth={2} />
            )}
          </span>

          <span className="flex-1 truncate">
            {isSigningOut ? "Signing out..." : "Log out"}
          </span>
        </button>
      </div>
    </aside>
  );
}