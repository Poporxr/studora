import { Lock } from "lucide-react";

export function StudentToolsPageTierBadge({
  tier,
}: {
  tier: "free" | "pro";
}) {
  if (tier === "free") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700 ring-1 ring-emerald-200">
        Free
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-indigo-600 ring-1 ring-indigo-200">
      <Lock className="h-2.5 w-2.5" strokeWidth={2.5} />
      Pro
    </span>
  );
}
