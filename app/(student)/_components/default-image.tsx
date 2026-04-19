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
    shell:
      "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.96)_100%)] dark:bg-[linear-gradient(180deg,rgba(17,24,39,0.96)_0%,rgba(15,23,42,0.98)_100%)]",
    orb: "bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.12),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(79,70,229,0.06),transparent_38%)]",
    icon: "bg-[#4f46e5] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-violet-500/10 text-violet-700 ring-violet-200/70",
  },
  blue: {
    shell:
      "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.96)_100%)] dark:bg-[linear-gradient(180deg,rgba(17,24,39,0.96)_0%,rgba(15,23,42,0.98)_100%)]",
    orb: "bg-[radial-gradient(circle_at_top_left,rgba(96,165,250,0.14),transparent_40%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.08),transparent_36%)]",
    icon: "bg-[#2563eb] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-sky-500/10 text-sky-700 ring-sky-200/70",
  },
  teal: {
    shell:
      "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.96)_100%)] dark:bg-[linear-gradient(180deg,rgba(17,24,39,0.96)_0%,rgba(15,23,42,0.98)_100%)]",
    orb: "bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.16),transparent_40%),radial-gradient(circle_at_bottom_right,rgba(20,184,166,0.08),transparent_36%)]",
    icon: "bg-[#0f766e] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-teal-500/10 text-teal-700 ring-teal-200/70",
  },
  amber: {
    shell:
      "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.96)_100%)] dark:bg-[linear-gradient(180deg,rgba(17,24,39,0.96)_0%,rgba(15,23,42,0.98)_100%)]",
    orb: "bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.16),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.08),transparent_38%)]",
    icon: "bg-[#f59e0b] text-white",
    text: "text-[var(--student-text)]",
    subtext: "text-[var(--student-text-muted)]",
    badge: "bg-amber-500/10 text-amber-700 ring-amber-200/70",
  },
  rose: {
    shell:
      "bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(248,250,252,0.96)_100%)] dark:bg-[linear-gradient(180deg,rgba(17,24,39,0.96)_0%,rgba(15,23,42,0.98)_100%)]",
    orb: "bg-[radial-gradient(circle_at_top_left,rgba(244,114,182,0.16),transparent_40%),radial-gradient(circle_at_bottom_right,rgba(251,113,133,0.08),transparent_36%)]",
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
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.44)_0%,rgba(255,255,255,0.82)_100%)] dark:bg-[linear-gradient(180deg,rgba(17,24,39,0.2)_0%,rgba(15,23,42,0.62)_100%)]" />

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
