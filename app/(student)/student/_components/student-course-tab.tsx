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
      className={`relative inline-flex items-center pb-3 text-[13px] font-medium transition ${
        active ? "text-[var(--student-accent)]" : "text-[var(--student-text-muted)]"
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        {icon}
        {label}
      </span>
      {active ? (
        <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-[var(--student-accent)]" />
      ) : null}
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
      className={`relative inline-flex items-center pb-3 text-[13px] font-medium transition ${
        active ? "text-[var(--student-accent)]" : "text-[var(--student-text-muted)]"
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        {icon}
        {label}
      </span>
      {active ? (
        <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-[var(--student-accent)]" />
      ) : null}
    </button>
  );
}
