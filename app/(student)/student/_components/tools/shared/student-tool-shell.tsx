import type { ReactNode } from "react";

import { StudentBackButton } from "../../student-back-button";

type StudentToolShellProps = {
  children: ReactNode;
  actions?: ReactNode;
  backLabel?: string;
  backHref?: string;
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
  backLabel = "Back to tools",
  backHref = "/student/tools",
  hideHeader = false,
  className = "space-y-4 pb-6 pt-1",
}: StudentToolShellProps) {
  return (
    <div className={className}>
      {hideHeader ? null : (
        <div className="flex items-center justify-between">
          <StudentBackButton
            label={backLabel}
            href={backHref}
            className={iconButtonClassName}
          />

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
