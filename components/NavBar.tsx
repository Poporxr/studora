"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";

import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import { marketingConfig } from "@/lib/marketing-config";

const navItems = [
  { name: "Home", href: "/", match: "home" },
  { name: "Tools", href: marketingConfig.toolsHref, match: "tools" },
  { name: "About", href: "/about", match: "about" },
  { name: "FAQs", href: "/faqs", match: "faqs" },
  { name: "Contact", href: "/contact", match: "contact" },
  { name: "Pricing", href: "/pricing", match: "pricing" },
] as const;

export default function NavBar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const waitlistHref = marketingConfig.waitlistHref;

  const isItemActive = (match: string) => {
    if (match === "home") {
      return pathname === "/";
    }

    if (match === "pricing") {
      return pathname === "/pricing";
    }

    if (match === "tools") {
      return pathname === marketingConfig.toolsHref;
    }

    if (match === "about") {
      return pathname === "/about";
    }

    if (match === "faqs") {
      return pathname === "/faqs";
    }

    if (match === "contact") {
      return pathname === "/contact";
    }

    return false;
  };

  const getNavItemClassName = (active: boolean) =>
    active
      ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
      : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]";

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--student-border)] bg-[color:var(--student-shell)]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="shrink-0"
          aria-label="Studora home"
          onClick={() => setIsOpen(false)}
        >
          <StudoraLogo
            compact
            className="h-9 w-auto text-[var(--student-text)] sm:h-10"
          />
        </Link>

        <nav className="hidden items-center gap-1 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)]/84 px-2 py-2 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-[12px] px-4 py-2 text-[14px] font-medium transition ${getNavItemClassName(
                isItemActive(item.match),
              )}`}
            >
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {marketingConfig.waitlistEnabled ? (
            <Link
              href={waitlistHref}
              className="inline-flex items-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
            >
              Join waitlist
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-5 py-2.5 text-[14px] font-semibold text-[var(--student-text)] transition hover:border-[var(--student-border-strong)] hover:bg-[var(--student-surface-alt)]"
              >
                Log in
              </Link>

              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[var(--student-accent-strong)]"
              >
                Get started
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
              </Link>
            </>
          )}
        </div>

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
      </div>

      {isOpen ? (
        <div className="border-t border-[var(--student-border)] bg-[color:var(--student-shell)]/98 px-4 py-4 sm:hidden">
          <div className="mx-auto max-w-7xl">
            <div className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)]/92 p-2 shadow-[0_14px_32px_rgba(15,23,42,0.06)]">
              <nav className="grid gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`rounded-[14px] px-4 py-3 text-[14px] font-medium transition ${getNavItemClassName(
                      isItemActive(item.match),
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
    </header>
  );
}
