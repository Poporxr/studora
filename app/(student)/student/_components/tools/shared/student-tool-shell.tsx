import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

type StudentToolShellProps = {
  children: ReactNode;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
  hideHeader?: boolean;
  className?: string;
};

type StudentToolIconButtonProps = {
  children: ReactNode;
  ariaLabel: string;
  onClick?: () => void;
  active?: boolean;
  type?: "button" | "submit" | "reset";
};

const iconButtonClassName =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]";

export function StudentToolShell({
  children,
  actions,
  backHref = "/student/tools",
  backLabel = "Back to tools",
  hideHeader = false,
  className = "space-y-4 pb-6 pt-1",
}: StudentToolShellProps) {
  return (
    <div className={className}>
      {hideHeader ? null : (
        <div className="flex items-center justify-between">
          <Link
            href={backHref}
            aria-label={backLabel}
            className={iconButtonClassName}
          >
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
          </Link>

          {actions ? <div className="flex gap-2">{actions}</div> : null}
        </div>
      )}

      {children}
    </div>
  );
}

export function StudentToolIconButton({
  children,
  ariaLabel,
  onClick,
  active = false,
  type = "button",
}: StudentToolIconButtonProps) {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      onClick={onClick}
      className={
        active
          ? "inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)] transition"
          : iconButtonClassName
      }
    >
      {children}
    </button>
  );
}
