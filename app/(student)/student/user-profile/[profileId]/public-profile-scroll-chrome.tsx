"use client";

import { useEffect } from "react";

export function PublicProfileScrollChrome() {
  useEffect(() => {
    const header = document.getElementById("student-public-profile-topbar");
    const tabs = document.getElementById("student-public-profile-tabs");
    const root = document.getElementById("student-public-profile-root");

    if (!header || !root) return;

    const desktopScroller = document.getElementById(
      "student-public-profile-left-scroll",
    );
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    let scrollElement: HTMLElement | Window = window;
    let lastTop = 0;
    let accumulated = 0;

    const getScrollTop = () =>
      scrollElement === window
        ? window.scrollY
        : (scrollElement as HTMLElement).scrollTop;

    const setTabOffset = (desktop: boolean, hidden = false) => {
      if (!tabs) return;

      if (desktop || hidden) {
        tabs.classList.remove("top-14");
        tabs.classList.add("top-0");
        return;
      }

      tabs.classList.remove("top-0");
      tabs.classList.add("top-14");
    };

    const configureScrollElement = () => {
      const isDesktop = mediaQuery.matches;
      scrollElement =
        isDesktop && desktopScroller ? desktopScroller : window;
      lastTop = getScrollTop();
      accumulated = 0;
      setTabOffset(isDesktop);
    };

    const onScroll = () => {
      const isDesktop = mediaQuery.matches;
      const currentTop = Math.max(getScrollTop(), 0);
      const delta = currentTop - lastTop;

      if (currentTop < 32) {
        accumulated = 0;
        header.classList.remove("-translate-y-full");
        header.classList.add("translate-y-0");
        setTabOffset(isDesktop);
      } else if (Math.abs(delta) > 0) {
        const changed =
          (delta > 0 && accumulated < 0) || (delta < 0 && accumulated > 0);
        accumulated = changed ? delta : accumulated + delta;

        if (accumulated > 30) {
          header.classList.add("-translate-y-full");
          header.classList.remove("translate-y-0");
          setTabOffset(isDesktop, true);
          accumulated = 0;
        } else if (accumulated < -30) {
          header.classList.remove("-translate-y-full");
          header.classList.add("translate-y-0");
          setTabOffset(isDesktop);
          accumulated = 0;
        }
      }

      lastTop = currentTop;
    };

    const onMediaChange = () => {
      scrollElement.removeEventListener("scroll", onScroll);
      configureScrollElement();
      scrollElement.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    };

    configureScrollElement();
    scrollElement.addEventListener("scroll", onScroll, { passive: true });
    mediaQuery.addEventListener("change", onMediaChange);

    return () => {
      scrollElement.removeEventListener("scroll", onScroll);
      mediaQuery.removeEventListener("change", onMediaChange);
    };
  }, []);

  return null;
}
