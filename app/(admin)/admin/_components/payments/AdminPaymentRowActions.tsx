"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MoreVertical } from "lucide-react";

function paymentHref(id: string) {
  return `/admin/payments/${id.toLowerCase()}`;
}

export function AdminPaymentRowActions({ paymentId }: { paymentId: string }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <div className="flex justify-end">
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
          aria-label={`Open actions for ${paymentId}`}
          aria-expanded={open}
        >
          <MoreVertical size={12.5} />
        </button>

        {open ? (
          <div className="absolute right-0 top-9 z-50 w-48 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
            <Link
              href={paymentHref(paymentId)}
              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
            >
              View payment
            </Link>
            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
              Download receipt
            </button>
            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
              Retry payment
            </button>
            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10">
              Issue refund
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
