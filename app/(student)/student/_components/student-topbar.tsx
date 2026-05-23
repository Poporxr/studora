"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Home, Search } from "lucide-react";
import { usePathname } from "next/navigation";

import { DefaultImage } from "./default-image";
import { StudentNotificationsTrigger } from "./student-notifications";
import type { StudentSession } from "../../student-shell-client";

type StudentTopbarProps = {
  user: StudentSession;
};

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Breadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <nav className="hidden min-w-0 items-center gap-1.5 md:flex">
      <Home size={12} className="shrink-0 text-[var(--student-text-soft)]" />
      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1;
        const label = segment
          .split("-")
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(" ");

        return (
          <span key={`${segment}-${index}`} className="flex min-w-0 items-center gap-1.5">
            <ChevronRight size={11} className="shrink-0 text-[var(--student-border-strong)]" />
            <span
              className={`truncate text-[12px] font-medium ${
                isLast
                  ? "text-[var(--student-accent)]"
                  : "text-[var(--student-text-muted)]"
              }`}
            >
              {label}
            </span>
          </span>
        );
      })}
    </nav>
  );
}

export function StudentTopbar({ user }: StudentTopbarProps) {
  return (
    <header className="sticky top-0 z-30 hidden h-[64px] shrink-0 items-center justify-between gap-4 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 backdrop-blur supports-[backdrop-filter]:bg-[var(--student-shell)] md:flex lg:px-5">
      <Breadcrumb />

      <div className="group hidden w-[260px] items-center gap-2 rounded-[9px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-[6px] text-[13px] transition focus-within:border-[var(--student-accent-border)] focus-within:shadow-[0_0_0_3px_rgba(29,155,240,0.1)] lg:flex">
        <Search size={13} className="shrink-0 text-[var(--student-text-soft)]" />
        <input
          placeholder="Search..."
          className="min-w-0 flex-1 border-none bg-transparent text-[13px] text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
        />
        <kbd className="shrink-0 whitespace-nowrap rounded border border-[var(--student-border)] bg-[var(--student-shell)] px-1.5 py-px font-mono text-[8px] text-[var(--student-text-soft)]">
          Ctrl K
        </kbd>
      </div>

      <div className="flex items-center gap-2">
        <StudentNotificationsTrigger
          className="relative flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
          iconClassName="h-[15px] w-[15px]"
          dotClassName="absolute right-[7px] top-[7px] h-[6px] w-[6px] rounded-full border-[1.5px] border-[var(--student-surface)] bg-[var(--student-accent)]"
        />

        <Link
          href="/student/profile"
          aria-label="Open student profile"
          className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--student-shell)]"
        >
          {user.imageUrl ? (
            <Image
              src={user.imageUrl}
              alt="Student profile image"
              width={34}
              height={34}
              className="h-[34px] w-[34px] rounded-full border border-[var(--student-border)] object-cover"
              unoptimized
            />
          ) : (
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials={getInitials(user.name)}
              tone="violet"
              className="h-[34px] w-[34px] rounded-full border border-[var(--student-border)]"
            />
          )}
        </Link>
      </div>
    </header>
  );
}
