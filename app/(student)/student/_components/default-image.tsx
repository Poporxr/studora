import type { LucideIcon } from "lucide-react";
import { BookOpen, GraduationCap, ImageIcon, UserRound } from "lucide-react";

type DefaultImageTone = "violet" | "blue" | "teal" | "amber" | "rose";
type DefaultImageVariant = "avatar" | "cover";

const toneStyles: Record<
  DefaultImageTone,
  {
    shell: string;
    orb: string;
    icon: string;
    text: string;
    subtext: string;
    badge: string;
  }
> = {
  violet: {
    shell: "bg-[var(--student-surface-alt)]",
    orb: "bg-transparent",
    icon: "bg-[var(--student-accent)] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-[var(--student-accent-border)]",
  },
  blue: {
    shell: "bg-[var(--student-surface-alt)]",
    orb: "bg-transparent",
    icon: "bg-[var(--student-accent)] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-sky-500/10 text-sky-700 ring-sky-200/70",
  },
  teal: {
    shell: "bg-[var(--student-surface-alt)]",
    orb: "bg-transparent",
    icon: "bg-[#0f766e] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-teal-500/10 text-teal-700 ring-teal-200/70",
  },
  amber: {
    shell: "bg-[var(--student-surface-alt)]",
    orb: "bg-transparent",
    icon: "bg-[#f59e0b] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-amber-500/10 text-amber-700 ring-amber-200/70",
  },
  rose: {
    shell: "bg-[var(--student-surface-alt)]",
    orb: "bg-transparent",
    icon: "bg-[#ef4444] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-rose-500/10 text-rose-700 ring-rose-200/70",
  },
};

type DefaultImageProps = {
  alt: string;
  className?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  initials?: string;
  tone?: DefaultImageTone;
  variant?: DefaultImageVariant;
  icon?: LucideIcon;
};

export function DefaultImage({
  alt,
  className = "",
  title,
  subtitle,
  badge,
  initials,
  tone = "violet",
  variant = "cover",
  icon: Icon = variant === "avatar" ? UserRound : ImageIcon,
}: DefaultImageProps) {
  const palette = toneStyles[tone];
  const avatarShell = "bg-[var(--student-surface)]";

  if (variant === "avatar") {
    return (
      <div
        aria-label={alt}
        role="img"
        className={`relative overflow-hidden ${avatarShell} ${className}`}
      >
        <div className="relative flex h-full w-full items-center justify-center">
          {initials ? (
            <span className="text-sm font-semibold tracking-[0.04em] text-[var(--student-text-muted)]">
              {initials}
            </span>
          ) : (
            <Icon className="h-4 w-4 text-[var(--student-text)]" strokeWidth={2.1} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={alt}
      role="img"
      className={`relative overflow-hidden ${palette.shell} ${className}`}
    >
      <div className={`absolute inset-0 ${palette.orb}`} />
      <div className="absolute inset-0 bg-transparent" />

      <div className="relative flex h-full flex-col justify-between p-3">
        <div className="flex items-start justify-between gap-3">
          {badge ? (
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] ring-1 ${palette.badge}`}
            >
              {badge}
            </span>
          ) : (
            <span />
          )}

          <span
            className={`flex h-10 w-10 items-center justify-center rounded-[14px] shadow-[0_14px_28px_rgba(0,0,0,0.18)] ${palette.icon}`}
          >
            <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
          </span>
        </div>

        {(title || subtitle) ? (
          <div className="max-w-[78%]">
            {title ? (
              <p className={`line-clamp-2 text-sm font-semibold ${palette.text}`}>
                {title}
              </p>
            ) : null}
            {subtitle ? (
              <p className={`mt-1 text-[11px] ${palette.subtext}`}>{subtitle}</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export const defaultImageIcons = {
  avatar: UserRound,
  course: GraduationCap,
  article: BookOpen,
};
