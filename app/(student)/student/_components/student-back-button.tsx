"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type StudentBackButtonProps = {
  label?: string;
  className?: string;
  href?: string;
  fallbackHref?: string;
};

export function StudentBackButton({
  label = "Go back",
  className = "inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]",
  href,
  fallbackHref = "/student/home",
}: StudentBackButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  function handleBack() {
    if (pending) return;
    setPending(true);
    const from = window.location.href;
    const fallback = () => {
      window.history.replaceState({ ...window.history.state, studoraNavigation: { path: fallbackHref, canGoBack: false } }, "");
      router.replace(fallbackHref);
    };
    if (window.history.state?.studoraNavigation?.canGoBack && window.history.length > 1) {
      router.back();
      timerRef.current = setTimeout(() => {
        // A duplicate history entry or a blocked back operation must not trap the user.
        if (window.location.href === from) fallback();
        setPending(false);
      }, 1200);
    } else {
      fallback();
      timerRef.current = setTimeout(() => setPending(false), 1200);
    }
  }

  if (href) {
    return (
      <Link href={href} aria-label={label} className={className}>
        <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      onClick={handleBack}
      disabled={pending}
      aria-busy={pending}
      className={className}
    >
      <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
    </button>
  );
}
