import Link from "next/link";

import type { ReactNode } from "react";

export function StudentCourseTab({
  href,
  label,
  active = false,
  icon,
}: {
  href: string;
  label: string;
  active?: boolean;
  icon?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`relative inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition ${
        active
          ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
          : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
      }`}
    >
      {icon}
      {label}
    </Link>
  );
}

export function StudentCourseTabButton({
  label,
  active = false,
  icon,
  onClick,
}: {
  label: string;
  active?: boolean;
  icon?: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[12.5px] font-semibold transition-all duration-200 ${
        active
          ? "bg-neutral-900 text-white shadow-sm dark:bg-white dark:text-neutral-900"
          : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
