"use client";

import { useState } from "react";

export function ExpandableDescription({
  className = "",
  collapsedLines = 1,
  text,
  threshold = 120,
}: {
  className?: string;
  collapsedLines?: 1 | 2 | 3;
  text: string;
  threshold?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = text.trim().length > threshold;
  const clampClass = collapsedLines === 3 ? "line-clamp-3" : collapsedLines === 2 ? "line-clamp-2" : "line-clamp-1";

  return (
    <div className={className}>
      <p className={expanded ? "" : clampClass}>{text}</p>
      {canExpand ? (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="mt-1 inline-flex text-[11px] font-bold text-[var(--student-accent)] transition hover:text-[var(--student-accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)]"
        >
          {expanded ? "Less" : "More"}
        </button>
      ) : null}
    </div>
  );
}
