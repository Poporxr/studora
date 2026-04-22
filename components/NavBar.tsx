import Link from "next/link";
import { ArrowRight, Menu } from "lucide-react";

import { StudoraLogo } from "@/app/(student)/student/_components/studora-logo";

const navItems = [
  { name: "Home", href: "/" },
  { name: "Courses", href: "/student/courses" },
  { name: "Tools", href: "/tools" },
  { name: "Resources", href: "/resources" },
  { name: "Blog", href: "/blog" },
  { name: "Pricing", href: "/pricing" },
];

export default function NavBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--student-border)] bg-[color:var(--student-shell)]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Studora home">
          <StudoraLogo
            compact
            className="h-9 w-auto text-[var(--student-text)] sm:h-10"
          />
        </Link>

        <nav className="hidden items-center gap-1 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)]/84 px-2 py-2 lg:flex">
          {navItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-[12px] px-4 py-2 text-[14px] font-medium transition ${
                index === 0
                  ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                  : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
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
        </div>

        <button
          type="button"
          aria-label="Open navigation menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] sm:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={2.2} />
        </button>
      </div>
    </header>
  );
}
