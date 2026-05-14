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
      className={`relative inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition ${
        active
          ? "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
          : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
