import { Sparkles } from "lucide-react";

export function StartChatSection({
  canStart,
  label = "Start Chat",
  onStart,
}: {
  canStart: boolean;
  label?: string;
  onStart: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onStart}
      disabled={!canStart}
      className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-5 py-3.5 text-[15px] font-bold text-white shadow-[0_12px_24px_rgba(29,155,240,0.24)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
      {label}
    </button>
  );
}
