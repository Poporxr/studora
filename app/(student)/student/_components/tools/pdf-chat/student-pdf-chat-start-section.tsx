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
      className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-slate-950 px-5 py-3 text-[13.5px] font-black text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)] transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
    >
      <Sparkles className="h-4.5 w-4.5" strokeWidth={2} />
      {label}
    </button>
  );
}
