"use client";

import type { ReactNode } from "react";

export function ProfileTwoColumnLayout({
  left,
  right,
}: {
  left: ReactNode;
  right: ReactNode;
}) {
  return (
    /*
     * Mobile: normal document flow, window scrolls everything.
     * Desktop: fixed-height layout, left feed scrolls independently,
     * right rail scrolls independently.
     */
    <div className="bg-[var(--student-app-bg)] md:flex md:h-full md:min-h-0 md:overflow-hidden">
      {/* LEFT — profile hero + tabs + feed */}
      <div
        id="student-public-profile-left-scroll"
        className="min-w-0 flex-1 md:h-full md:min-h-0 md:overflow-y-auto md:[-ms-overflow-style:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden"
      >
        {left}
      </div>

      {/* RIGHT RAIL — independent scroll */}
      <aside className="hidden h-full w-[300px] shrink-0 overflow-y-auto border-l border-slate-200 dark:border-[var(--student-border)] lg:block xl:w-[340px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="pb-24">{right}</div>
      </aside>
    </div>
  );
}
