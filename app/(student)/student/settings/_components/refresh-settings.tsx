"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
export function RefreshSettings() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <button aria-label="Refresh" disabled={pending} onClick={() => startTransition(() => router.refresh())} className="p-3"><RefreshCw size={18} className={pending ? "animate-spin" : ""} /></button>;
}
