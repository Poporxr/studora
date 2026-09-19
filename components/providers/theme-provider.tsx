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

    const getFallbackTheme = () =>
      window.location.pathname.startsWith("/student")
        ? "dark"
        : mediaQuery.matches
          ? "dark"
          : "light";

    const applyResolvedTheme = () => {
      const storedTheme = window.localStorage.getItem("studora-theme");
      const resolvedTheme =
        storedTheme === "dark" || storedTheme === "light"
          ? storedTheme
          : storedTheme === "system" ? mediaQuery.matches ? "dark" : "light" : getFallbackTheme();

      document.documentElement.classList.toggle(
        "dark",
        resolvedTheme === "dark",
      );
    };

    applyResolvedTheme();

    const handleDefaultThemeChange = () => {
      const storedTheme = window.localStorage.getItem("studora-theme");

      if (storedTheme !== "dark" && storedTheme !== "light") {
        applyResolvedTheme();
      }
    };

    const handleStoredThemeChange = () => {
      applyResolvedTheme();
    };

    mediaQuery.addEventListener("change", handleDefaultThemeChange);
    window.addEventListener("popstate", handleDefaultThemeChange);
    window.addEventListener("storage", handleStoredThemeChange);
    window.addEventListener("studora-theme-change", handleStoredThemeChange);

    return () => {
      mediaQuery.removeEventListener("change", handleDefaultThemeChange);
      window.removeEventListener("popstate", handleDefaultThemeChange);
      window.removeEventListener("storage", handleStoredThemeChange);
      window.removeEventListener("studora-theme-change", handleStoredThemeChange);
    };
  }, []);

  return <>{children}</>;
}
