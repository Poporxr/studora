"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

export function AdminBackButton({
  children,
  className = "",
  iconClassName = "h-4 w-4",
  iconWrapperClassName,
  iconSize,
  label = "Go back",
}: {
  children?: ReactNode;
  className?: string;
  iconClassName?: string;
  iconWrapperClassName?: string;
  iconSize?: number;
  label?: string;
}) {
  const router = useRouter();

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => router.back()}
      className={className}
    >
      {iconWrapperClassName ? (
        <span className={iconWrapperClassName}>
          <ArrowLeft className={iconClassName} size={iconSize} />
        </span>
      ) : (
        <ArrowLeft className={iconClassName} size={iconSize} />
      )}
      {children}
    </button>
  );
}
