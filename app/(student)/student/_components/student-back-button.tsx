"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type StudentBackButtonProps = {
  label?: string;
  className?: string;
  href?: string;
};

export function StudentBackButton({
  label = "Go back",
  className = "inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]",
  href,
}: StudentBackButtonProps) {
  const router = useRouter();

  function handleBack() {
    if (window.history.length > 1) router.back();
    else router.push("/student/home");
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
      className={className}
    >
      <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
    </button>
  );
}
