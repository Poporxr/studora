"use client";

import Image from "next/image";
import Link from "next/link";
import { GraduationCap, School } from "lucide-react";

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

export function StudentTopbar({ user }: StudentTopbarProps) {
  return (
    <header className="sticky top-0 z-30 hidden h-[64px] shrink-0 items-center justify-between gap-4 border-b border-[var(--student-border)] bg-[var(--student-shell)] px-4 backdrop-blur supports-[backdrop-filter]:bg-[var(--student-shell)] md:flex lg:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
          <School className="h-5 w-5" strokeWidth={2.2} />
        </div>

        <div className="min-w-0">
          <p className="truncate text-[13px] font-black tracking-tight text-[var(--student-text)]">
            {user.university || "Student Library"}
          </p>
          <div className="mt-0.5 flex min-w-0 items-center gap-2 text-[11px] font-semibold text-[var(--student-text-muted)]">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[var(--student-text-soft)]" strokeWidth={2.2} />
              <span className="truncate">{user.department || "Academic Resources"}</span>
            </span>
            {user.level ? (
              <>
                <span className="h-1 w-1 shrink-0 rounded-full bg-[var(--student-border-strong)]" />
                <span className="shrink-0">{user.level}</span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <StudentNotificationsTrigger
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
          iconClassName="h-4 w-4"
          dotClassName="absolute right-[8px] top-[8px] h-[6px] w-[6px] rounded-full border-[1.5px] border-[var(--student-surface)] bg-[var(--student-accent)]"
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
              width={40}
              height={40}
              className="h-10 w-10 rounded-full border border-[var(--student-border)] object-cover"
              unoptimized
            />
          ) : (
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials={getInitials(user.name)}
              tone="violet"
              className="h-10 w-10 rounded-full border border-[var(--student-border)]"
            />
          )}
        </Link>
      </div>
    </header>
  );
}
