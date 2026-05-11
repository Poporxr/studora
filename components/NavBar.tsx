import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";
import { NavBarDesktopLinks, NavBarMobileMenu } from "@/components/NavBarClient";
import { navItems } from "@/components/nav-bar-data";
import { marketingConfig } from "@/lib/marketing-config";

export default function NavBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--student-border)] bg-[color:var(--student-shell)]/95 backdrop-blur-xl relative">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Studora home">
          <StudoraLogo
            compact
            className="h-9 w-auto text-[var(--student-text)]"
          />
        </Link>

        <NavBarDesktopLinks items={navItems} />

        <div className="hidden items-center gap-2 sm:flex">
          {marketingConfig.waitlistEnabled ? (
            <Link
              href={marketingConfig.waitlistHref}
              className="inline-flex items-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
            >
              Join waitlist
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-[11px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-2.5 text-[13px] font-medium text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]"
              >
                Log in
              </Link>

              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 rounded-[11px] bg-[var(--student-accent)] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[var(--student-accent-strong)]"
              >
                Get started
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </>
          )}
        </div>

        <NavBarMobileMenu items={navItems} />
      </div>
    </header>
  );
}
