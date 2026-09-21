import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export function SettingsScreen({ title, children, action, footer }: { title: string; children: ReactNode; back?: string; action?: ReactNode; footer?: ReactNode }) {
  return <section aria-label={title} className="flex h-full min-h-0 w-full flex-col text-[var(--student-text)]">
    {action && <div className="absolute right-2 top-[calc(env(safe-area-inset-top)+6px)] z-30">{action}</div>}
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain"><div className="mx-auto w-full max-w-[640px] space-y-4 px-5 pt-5 pb-[max(24px,env(safe-area-inset-bottom))]">{children}</div></div>
    {footer && <footer className="shrink-0 border-t border-[var(--student-border)] bg-[var(--student-surface)] px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]"><div className="mx-auto w-full max-w-[600px]">{footer}</div></footer>}
  </section>;
}

export function SettingsRow({ href, children, icon, detail }: { href: string; children: ReactNode; icon?: ReactNode; detail?: ReactNode }) {
  return <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-[var(--student-surface-alt)]">
    {icon}<span className="min-w-0 flex-1 text-[15px] font-semibold">{children}</span>{detail}<ChevronRight size={18} className="shrink-0 text-[var(--student-text-muted)]" />
  </Link>;
}

export const settingsSurface = "rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] p-4";
export const settingsButton = "flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--student-text)] px-4 py-3 text-center text-[15px] font-bold text-[var(--student-surface)] disabled:opacity-50";
