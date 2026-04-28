"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";

import { marketingConfig } from "@/lib/marketing-config";
import type { NavItem } from "@/components/nav-bar-data";

function isNavItemActive(pathname: string, match: NavItem["match"]) {
  if (match === "home") return pathname === "/";
  if (match === "tools") return pathname === marketingConfig.toolsHref;
  return pathname === `/${match}`;
}

function getNavItemClassName(active: boolean) {
  return active
    ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
    : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]";
}

export function NavBarDesktopLinks({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-1 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)]/84 px-2 py-2 lg:flex">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`rounded-[12px] px-4 py-2 text-[14px] font-medium transition ${getNavItemClassName(
            isNavItemActive(pathname, item.match),
          )}`}
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}

export function NavBarMobileMenu({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const waitlistHref = marketingConfig.waitlistHref;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-label="Open navigation menu"
        className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] sm:hidden"
      >
        {isOpen ? (
          <X className="h-5 w-5" strokeWidth={2.2} />
        ) : (
          <Menu className="h-5 w-5" strokeWidth={2.2} />
        )}
      </button>

      {isOpen ? (
        <div className="absolute left-0 top-full w-full border-t border-[var(--student-border)] bg-[color:var(--student-shell)]/98 px-4 py-4 sm:hidden">
          <div className="mx-auto max-w-7xl">
            <div className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)]/92 p-2 shadow-[0_14px_32px_rgba(15,23,42,0.06)]">
              <nav className="grid gap-1">
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`rounded-[14px] px-4 py-3 text-[14px] font-medium transition ${getNavItemClassName(
                      isNavItemActive(pathname, item.match),
                    )}`}
                  >
                    {item.name}
                  </Link>
                ))}
              </nav>

              <div className="mt-3 grid gap-2 border-t border-[var(--student-border)] pt-3">
                {marketingConfig.waitlistEnabled ? (
                  <Link
                    href={waitlistHref}
                    onClick={() => setIsOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-4 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
                  >
                    Join waitlist
                    <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setIsOpen(false)}
                      className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
                    >
                      Log in
                    </Link>

                    <Link
                      href="/signup"
                      onClick={() => setIsOpen(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-4 py-3 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
                    >
                      Get started
                      <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
