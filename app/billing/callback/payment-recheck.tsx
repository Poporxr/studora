"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
export function PaymentRecheck() {
  const router = useRouter();
  const [attempts, setAttempts] = useState(0);
  useEffect(() => {
    if (attempts >= 8) return;
    const timer = setTimeout(() => { setAttempts(value => value + 1); router.refresh(); }, 4000);
    return () => clearTimeout(timer);
  }, [attempts, router]);
  return <button className="mt-6 rounded-full border px-5 py-3 text-sm font-semibold" onClick={() => { setAttempts(0); router.refresh(); }}>Check payment again</button>;
}
