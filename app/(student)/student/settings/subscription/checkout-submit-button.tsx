"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, Loader2 } from "lucide-react";

const CHECKOUT_LOADING_LABELS = [
  "Preparing checkout",
  "Spelunking the details",
  "Chunking the request",
  "Securing your session",
  "Almost ready",
];

export function CheckoutSubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  const [labelIndex, setLabelIndex] = useState(0);

  useEffect(() => {
    if (!pending) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setLabelIndex((current) => (current + 1) % CHECKOUT_LOADING_LABELS.length);
    }, 1200);

    return () => window.clearInterval(intervalId);
  }, [pending]);

  const loadingLabel =
    CHECKOUT_LOADING_LABELS[pending ? labelIndex : 0] ?? CHECKOUT_LOADING_LABELS[0];

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--student-accent)] px-4 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)] disabled:cursor-wait disabled:opacity-80"
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {loadingLabel}
        </>
      ) : (
        <>
          {label}
          <ArrowRight className="h-4 w-4" />
        </>
      )}
    </button>
  );
}
