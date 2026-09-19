import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export function SettingsScreen({ title, children, back = "/student/settings", action }: { title: string; children: ReactNode; back?: string; action?: ReactNode }) {
  return <section className="mx-auto w-full max-w-[640px] text-[var(--student-text)]">
    <header className="mb-5 flex min-h-14 items-center gap-3 border-b border-[var(--student-border)] pb-3">
      <Link href={back} aria-label="Go back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[var(--student-surface-alt)]"><ArrowLeft size={22} /></Link>
      <h1 className="min-w-0 flex-1 text-[20px] font-bold">{title}</h1>{action}
    </header>
    <div className="space-y-4 pb-8">{children}</div>
  </section>;
}

export function SettingsRow({ href, children, icon, detail }: { href: string; children: ReactNode; icon?: ReactNode; detail?: ReactNode }) {
  return <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-[var(--student-surface-alt)]">
    {icon}<span className="min-w-0 flex-1 text-[15px] font-semibold">{children}</span>{detail}<ChevronRight size={18} className="shrink-0 text-[var(--student-text-muted)]" />
  </Link>;
}

export const settingsSurface = "rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] p-4";
export const settingsButton = "flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--student-text)] px-4 py-3 text-center text-[15px] font-bold text-[var(--student-surface)] disabled:opacity-50";
