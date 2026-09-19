import Link from "next/link";
import { ArrowRight, Crown, X } from "lucide-react";
import type { SageClientError } from "@/lib/sage-client-error";
export function SageAccessBanner({ error, onClose }: { error: SageClientError; onClose: () => void }) {
  return <div role="alert" className="mx-4 my-3 shrink-0 rounded-[24px] border border-black/10 bg-[#fff7e4] p-4 text-[#111] shadow-sm dark:bg-[#f8f1dd]">
    <div className="flex items-start gap-3"><span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.08]"><Crown size={18} /></span><div className="min-w-0 flex-1"><h2 className="text-[17px] font-black leading-[22px]">{error.title}</h2><p className="mt-1 text-[13.5px] font-semibold leading-[19px] text-black/70">{error.message}</p>{error.showPlans && <Link href="/student/settings/subscription" className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-bold underline">View plans<ArrowRight size={15} /></Link>}{error.title === "Sign in required" && <Link href="/sign-in" className="mt-2 inline-flex min-h-11 items-center text-sm font-bold underline">Sign in</Link>}</div><button aria-label="Dismiss Sage message" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"><X size={21} /></button></div>
  </div>;
}
