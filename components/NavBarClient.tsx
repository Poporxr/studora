"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";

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

function PillMenuIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex flex-col items-end justify-center text-current"
      style={{
        width: 28,
        height: 21,
        gap: 5,
      }}
    >
      {/* top: medium */}
      <span
        className="block bg-current opacity-90"
        style={{
          width: 21,
          height: 4,
          borderRadius: 999,
        }}
      />

      {/* middle: longest */}
      <span
        className="block bg-current"
        style={{
          width: 28,
          height: 4,
          borderRadius: 999,
        }}
      />

      {/* bottom: short */}
      <span
        className="block bg-current opacity-80"
        style={{
          width: 16,
          height: 4,
          borderRadius: 999,
        }}
      />
    </span>
  );
}

export function NavBarDesktopLinks({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-1 rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)]/80 px-1.5 py-1.5 lg:flex">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition ${getNavItemClassName(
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
  onClick={() => setIsOpen((v) => !v)}
  aria-expanded={isOpen}
  aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] sm:hidden"
>
  {isOpen ? (
    <X className="h-5 w-5" strokeWidth={2.2} />
  ) : (
    <PillMenuIcon />
  )}
</button>

      {isOpen && (
        <div className="absolute left-0 top-full w-full border-t border-[var(--student-border)] bg-[color:var(--student-shell)]/98 px-4 py-3 sm:hidden">
          <div className="mx-auto max-w-7xl">
            <div className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)]/92 p-2">
              <nav className="grid gap-1">
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`rounded-[11px] px-3 py-2.5 text-[13px] font-medium transition ${getNavItemClassName(
                      isNavItemActive(pathname, item.match),
                    )}`}
                  >
                    {item.name}
                  </Link>
                ))}
              </nav>

              <div className="mt-2.5 grid gap-2 border-t border-[var(--student-border)] pt-2.5">
                {marketingConfig.waitlistEnabled ? (
                  <Link
                    href={waitlistHref}
                    onClick={() => setIsOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
                  >
                    Join waitlist
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setIsOpen(false)}
                      className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
                    >
                      Log in
                    </Link>

                    <Link
                      href="/signup"
                      onClick={() => setIsOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
                    >
                      Get started
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}