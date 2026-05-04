"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Newspaper } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";
import {
  isStudentNavItemActive,
  studentNavItems,
} from "./student-nav-config";

export function StudentSidebar() {
  const { signOut } = useClerk();
  const { showToast } = useToast();
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const blogActive =
    pathname === "/student/blog" || pathname.startsWith("/student/blog/");

  const handleSignOut = async () => {
    if (isSigningOut) {
      return;
    }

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
    <aside className="hidden h-full w-[280px] shrink-0 border-r border-[var(--student-border)] bg-[var(--student-surface)] lg:flex lg:flex-col">
      <div className="flex h-full flex-col px-4 py-5">
        <div className="mb-6 px-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--student-text-soft)]">
            Navigation
          </p>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar">
          {studentNavItems.map((item) => {
            const active = isStudentNavItemActive(pathname, item);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-slate-600 ${
                  active
                    ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)] shadow-[0_8px_18px_rgba(79,70,229,0.10)]"
                    : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                }`}
              >
                <span
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                    active
                      ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                      : "border-transparent bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] group-hover:bg-[var(--student-border)] group-hover:text-[var(--student-text)]"
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" strokeWidth={2} />
                  {item.showIndicator && !active ? (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
                  ) : null}
                </span>

                <span className="flex-1 text-sm font-medium">{item.label}</span>

                {active ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--student-accent)]" />
                ) : null}
              </Link>
            );
          })}

          <Link
            href="/student/blog"
            aria-current={blogActive ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-slate-600 ${
              blogActive
                ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)] shadow-[0_8px_18px_rgba(79,70,229,0.10)]"
                : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
            }`}
          >
            <span
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                blogActive
                  ? "border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "border-transparent bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] group-hover:bg-[var(--student-border)] group-hover:text-[var(--student-text)]"
              }`}
            >
              <Newspaper className="h-4.5 w-4.5" strokeWidth={2} />
            </span>

            <span className="flex-1 text-sm font-medium">Blog</span>

            {blogActive ? (
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--student-accent)]" />
            ) : null}
          </Link>
        </nav>

        <div className="mt-4 border-t border-[var(--student-border)] pt-2">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            aria-busy={isSigningOut}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[var(--student-text-muted)] transition hover:bg-red-500/10 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-75 dark:hover:bg-red-500/12 dark:hover:text-red-400"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--student-surface-alt)] text-[var(--student-text-muted)] transition group-hover:bg-red-500/12 group-hover:text-red-500 dark:group-hover:bg-red-500/14 dark:group-hover:text-red-400">
              {isSigningOut ? (
                <Spinner className="h-4.5 w-4.5 text-red-500" />
              ) : (
                <LogOut className="h-4.5 w-4.5" strokeWidth={2} />
              )}
            </span>
            <span className="text-sm font-medium">
              {isSigningOut ? "Signing out..." : "Log out"}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
