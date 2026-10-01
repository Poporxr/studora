import Link from "next/link";
import { X } from "lucide-react";
import type { SageClientError } from "@/lib/sage-client-error";
export function SageAccessBanner({ error, onClose, onStudy }: { error: SageClientError; onClose: () => void; onStudy?: () => void }) {
  return <div role="alert" className="mx-3 my-2 flex shrink-0 items-start gap-2 rounded-lg border border-amber-200/70 bg-amber-50 px-3 py-2 text-slate-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-slate-100">
    <div className="min-w-0 flex-1 text-xs leading-5"><p className="font-semibold">{error.title}</p><p className="text-slate-600 dark:text-slate-300">{error.message}</p>
      {onStudy ? <button type="button" onClick={onStudy} className="min-h-8 font-semibold underline">Switch to Study</button> : null}
      {error.showPlans ? <Link href="/student/settings/subscription" className="inline-flex min-h-8 items-center font-semibold underline">View plans</Link> : null}
      {error.title === "Sign in required" ? <Link href="/sign-in" className="inline-flex min-h-8 items-center font-semibold underline">Sign in</Link> : null}
    </div><button type="button" aria-label="Dismiss Sage message" onClick={onClose} className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"><X size={16} /></button>
  </div>;
}
