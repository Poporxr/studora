"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyResolvedTheme = () => {
      const storedTheme = window.localStorage.getItem("studora-theme");
      const resolvedTheme =
        storedTheme === "dark" || storedTheme === "light"
          ? storedTheme
          : mediaQuery.matches
            ? "dark"
            : "light";

      document.documentElement.classList.toggle(
        "dark",
        resolvedTheme === "dark",
      );
    };

    applyResolvedTheme();

    const handleSystemThemeChange = () => {
      const storedTheme = window.localStorage.getItem("studora-theme");

      if (storedTheme !== "dark" && storedTheme !== "light") {
        applyResolvedTheme();
      }
    };

    const handleStoredThemeChange = () => {
      applyResolvedTheme();
    };

    mediaQuery.addEventListener("change", handleSystemThemeChange);
    window.addEventListener("storage", handleStoredThemeChange);
    window.addEventListener("studora-theme-change", handleStoredThemeChange);

    return () => {
      mediaQuery.removeEventListener("change", handleSystemThemeChange);
      window.removeEventListener("storage", handleStoredThemeChange);
      window.removeEventListener("studora-theme-change", handleStoredThemeChange);
    };
  }, []);

  return <>{children}</>;
}
