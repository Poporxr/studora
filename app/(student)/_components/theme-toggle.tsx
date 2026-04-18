"use client";

import { MoonStar, SunMedium } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

type ThemeToggleProps = {
  showLabel?: boolean;
  className?: string;
};

export function ThemeToggle({
  showLabel = false,
  className = "",
}: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <button
      type="button"
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3 py-2 text-slate-700 shadow-[0_12px_32px_rgba(15,23,42,0.08)] backdrop-blur-xl transition hover:border-violet-300/60 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-100 dark:shadow-[0_16px_40px_rgba(0,0,0,0.25)] dark:hover:border-violet-400/35 dark:hover:text-violet-200 ${className}`}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-amber-500 dark:bg-white/10 dark:text-violet-200">
        {isDark ? (
          <MoonStar className="h-4 w-4" strokeWidth={2} />
        ) : (
          <SunMedium className="h-4 w-4" strokeWidth={2} />
        )}
      </span>
      {showLabel ? (
        <span className="text-sm font-medium">
          {isDark ? "Dark mode" : "Light mode"}
        </span>
      ) : null}
    </button>
  );
}
