"use client";

import Image from "next/image";
import Link from "next/link";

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
    <header className="sticky top-0 z-30 hidden h-[56px] shrink-0 items-center justify-end gap-3 border-b border-slate-200/80 bg-[#f5f5f5]/90 px-4 backdrop-blur-xl md:flex lg:px-5 dark:border-white/[0.06] dark:bg-[#0d0d0d]/90">
      <div className="flex items-center gap-2">
        <StudentNotificationsTrigger
          className="relative flex h-10 w-10 items-center justify-center rounded-[10px] border border-slate-200/80 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:border-white/[0.06] dark:bg-[#111] dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 dark:focus-visible:ring-white/20"
          iconClassName="h-4 w-4"
          dotClassName="absolute right-[8px] top-[8px] h-[6px] w-[6px] rounded-full border-[1.5px] border-white bg-[var(--student-accent)] dark:border-[#111]"
        />

        <Link
          href="/student/profile"
          aria-label="Open student profile"
          className="shrink-0 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20"
        >
          {user.imageUrl ? (
            <Image
              src={user.imageUrl}
              alt="Student profile image"
              width={40}
              height={40}
              className="h-10 w-10 rounded-[10px] border border-slate-200/80 object-cover dark:border-white/[0.06]"
              unoptimized
            />
          ) : (
            <DefaultImage
              alt="Student profile image"
              variant="avatar"
              initials={getInitials(user.name)}
              tone="violet"
              className="h-10 w-10 rounded-[10px] border border-slate-200/80 dark:border-white/[0.06]"
            />
          )}
        </Link>
      </div>
    </header>
  );
}
