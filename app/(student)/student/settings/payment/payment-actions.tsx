"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { checkPayment } from "./actions";
import { settingsButton } from "../_components/settings-screen";
export function PaymentActions({ reference, pending, receipt }: { reference: string; pending: boolean; receipt?: string | null }) {
  const [message, setMessage] = useState("");
  const [busy, startTransition] = useTransition();
  const router = useRouter();
  return <div className="space-y-3">
    {message && <p role="status" className="text-sm">{message}</p>}
    {pending && <><button disabled={busy} className={settingsButton} onClick={() => startTransition(async () => { try { const result = await checkPayment(reference); setMessage(result.error ?? "Payment status checked. If it is still pending, please wait before checking again."); router.refresh(); } catch { setMessage("Couldn't check payment. Check your connection and try again."); } })}>{busy ? "Checking payment..." : "Check payment status"}</button><Link className="flex min-h-12 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-sm font-semibold" href="/student/settings/help">Get help with this payment</Link></>}
    {receipt ? <a className={settingsButton} href={receipt} target="_blank" rel="noopener noreferrer">Open receipt</a> : <button className={settingsButton} onClick={async () => { try { await navigator.clipboard.writeText(reference); setMessage("Reference copied."); } catch { setMessage("Couldn't copy. Select and copy the reference above."); } }}>Copy reference</button>}
  </div>;
}
