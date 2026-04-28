"use client";

import { useEffect } from "react";

export function useStudentMobileNavVisibility(
  hidden: boolean,
  onStandaloneChange?: (active: boolean) => void,
  standaloneActive = hidden,
) {
  useEffect(() => {
    onStandaloneChange?.(standaloneActive);

    window.dispatchEvent(
      new CustomEvent("student-mobile-nav-visibility", {
        detail: { hidden },
      }),
    );

    return () => {
      window.dispatchEvent(
        new CustomEvent("student-mobile-nav-visibility", {
          detail: { hidden: false },
        }),
      );
      onStandaloneChange?.(false);
    };
  }, [hidden, onStandaloneChange, standaloneActive]);
}
