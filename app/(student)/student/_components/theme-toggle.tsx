"use client";

import { useSyncExternalStore } from "react";

type ThemeToggleProps = {
  className?: string;
};

type Theme = "light" | "dark";

const themeChangeEvent = "studora-theme-change";

function resolveTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }

  const storedTheme = window.localStorage.getItem("studora-theme");

  if (storedTheme === "dark" || storedTheme === "light") {
    return storedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function subscribeToThemeChanges(onStoreChange: () => void) {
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

export function ThemeToggle({
  className = "",
}: ThemeToggleProps) {
  const theme = useSyncExternalStore(
    subscribeToThemeChanges,
    resolveTheme,
    getServerThemeSnapshot,
  );
  const isDark = theme === "dark";

  const toggleTheme = () => {
    const nextTheme = isDark ? "light" : "dark";

    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    window.localStorage.setItem("studora-theme", nextTheme);
    window.dispatchEvent(new Event(themeChangeEvent));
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
