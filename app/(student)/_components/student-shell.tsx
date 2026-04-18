import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

type StudentPageShellProps = {
  title: string;
  description: string;
  eyebrow?: string;
  children?: ReactNode;
};

export function StudentPageShell({
  title,
  description,
  eyebrow = "Student Portal",
  children,
}: StudentPageShellProps) {
  return (
    <section className="space-y-6 lg:space-y-8">
      <header className="relative overflow-hidden rounded-[30px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.92)_0%,rgba(245,247,255,0.84)_100%)] p-6 shadow-[0_24px_80px_rgba(15,23,42,0.10)] backdrop-blur-2xl transition-colors duration-300 sm:p-8 lg:p-10 dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.06)_0%,rgba(255,255,255,0.03)_100%)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.3)]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-10 top-0 h-32 w-32 rounded-full bg-violet-500/12 blur-3xl dark:bg-violet-500/15" />
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-fuchsia-500/8 blur-3xl dark:bg-fuchsia-500/10" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-300/80 to-transparent dark:via-white/20" />
        </div>

        <div className="relative space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-violet-600 dark:text-violet-300/95">
            {eyebrow}
          </p>

          <div className="max-w-4xl space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl dark:text-white">
              {title}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base lg:text-lg dark:text-zinc-300">
              {description}
            </p>
          </div>
        </div>
      </header>

      {children}
    </section>
  );
}

type LinkItem = {
  href: string;
  label: string;
  hint: string;
};

type StudentLinkGridProps = {
  items: LinkItem[];
};

export function StudentLinkGrid({ items }: StudentLinkGridProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="group relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.88)_0%,rgba(245,247,255,0.82)_100%)] p-6 shadow-[0_18px_50px_rgba(15,23,42,0.10)] transition-all duration-300 hover:-translate-y-1 hover:border-violet-300/60 hover:shadow-[0_28px_70px_rgba(124,58,237,0.12)] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05)_0%,rgba(255,255,255,0.03)_100%)] dark:shadow-[0_18px_50px_rgba(0,0,0,0.24)] dark:hover:border-violet-400/30 dark:hover:shadow-[0_28px_70px_rgba(76,29,149,0.22)]"
        >
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-violet-500/10 blur-2xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-300/80 to-transparent dark:via-white/20" />
          </div>

          <div className="relative flex h-full flex-col justify-between gap-8">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-950 transition-colors duration-300 group-hover:text-violet-700 dark:text-white dark:group-hover:text-violet-200">
                {item.label}
              </h2>
              <p className="text-sm leading-6 text-slate-600 dark:text-zinc-400">
                {item.hint}
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm font-medium text-violet-600 dark:text-violet-300">
              <span>Open</span>
              <ChevronRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
