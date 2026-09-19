"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

type ThemeToggleProps = {
  className?: string;
};

type Theme = "light" | "dark";

export const themeChangeEvent = "studora-theme-change";

export function resolveTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }

  const storedTheme = window.localStorage.getItem("studora-theme");

  if (storedTheme === "dark" || storedTheme === "light") {
    return storedTheme;
  }

  if (storedTheme === "system") return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  if (window.location.pathname.startsWith("/student")) {
    return "dark";
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function subscribeToThemeChanges(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(themeChangeEvent, onStoreChange);

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  mediaQuery.addEventListener("change", onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(themeChangeEvent, onStoreChange);
    mediaQuery.removeEventListener("change", onStoreChange);
  };
}

function getServerThemeSnapshot(): Theme {
  return "light";
}

export function setStudentTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  window.localStorage.setItem("studora-theme", theme);
  window.dispatchEvent(new Event(themeChangeEvent));
}

function useStudentTheme() {
  return useSyncExternalStore(
    subscribeToThemeChanges,
    resolveTheme,
    getServerThemeSnapshot,
  );
}

export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const theme = useStudentTheme();
  const isDark = theme === "dark";

  const toggleTheme = () => {
    setStudentTheme(isDark ? "light" : "dark");
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      onClick={toggleTheme}
      className={`relative inline-flex h-8 w-14 cursor-pointer items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] ${
        isDark
          ? "border-[var(--student-accent)] bg-[var(--student-accent)]"
          : "border-[var(--student-border-strong)] bg-[var(--student-surface-muted)]"
      } ${className}`}
    >
      <span
        className={`absolute h-6 w-6 rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.18)] transition-transform ${
          isDark ? "translate-x-7" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function ThemeIconToggle({ className = "" }: ThemeToggleProps) {
  const theme = useStudentTheme();
  const isDark = theme === "dark";

  return (
    <div
      className={`inline-flex items-center rounded-[10px] border border-slate-200/80 bg-white p-1 shadow-[0_1px_4px_rgba(15,23,42,0.06)] dark:border-white/[0.06] dark:bg-white/[0.04] dark:shadow-none ${className}`}
      aria-label="Choose theme"
    >
      <button
        type="button"
        aria-label="Use light mode"
        aria-pressed={!isDark}
        title="Light mode"
        onClick={() => setStudentTheme("light")}
        className={`flex h-8 w-8 items-center justify-center rounded-[8px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20 ${
          isDark
            ? "text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
            : "bg-slate-950 text-white shadow-[0_2px_6px_rgba(15,23,42,0.14)]"
        }`}
      >
        <Sun className="h-[17px] w-[17px]" strokeWidth={2.3} />
      </button>
      <button
        type="button"
        aria-label="Use dark mode"
        aria-pressed={isDark}
        title="Dark mode"
        onClick={() => setStudentTheme("dark")}
        className={`flex h-8 w-8 items-center justify-center rounded-[8px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 dark:focus-visible:ring-white/20 ${
          isDark
            ? "bg-white text-slate-950 shadow-[0_2px_6px_rgba(0,0,0,0.24)]"
            : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        }`}
      >
        <Moon className="h-[17px] w-[17px]" strokeWidth={2.3} />
      </button>
    </div>
  );
}
