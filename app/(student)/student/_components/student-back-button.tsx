"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type StudentBackButtonProps = {
  label?: string;
  className?: string;
};

export function StudentBackButton({
  label = "Go back",
  className = "inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] transition hover:bg-[var(--student-surface-alt)]",
}: StudentBackButtonProps) {
  const router = useRouter();

  function handleBack() {
    router.back();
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
