"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";

export function ProfileImageZoom({
  children,
  alt,
  className,
  height,
  src,
  width,
}: {
  children?: ReactNode;
  alt: string;
  className: string;
  height: number;
  src: string;
  width: number;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={`Open ${alt}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
        className="inline-flex shrink-0 self-start rounded-full outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--student-shell)]"
      >
        {children ?? <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          className={className}
          unoptimized
        />}
      </button>

      <div
        className={`fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-5 backdrop-blur-md transition duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!open}
      >
        <button
          type="button"
          aria-label="Close profile image preview"
          onClick={() => setOpen(false)}
          className="absolute inset-0 cursor-zoom-out"
        />
        <button
          type="button"
          aria-label="Close profile image preview"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <X className="h-5 w-5" strokeWidth={2.2} />
        </button>
        <div
          className={`relative h-[min(78vw,420px)] w-[min(78vw,420px)] overflow-hidden rounded-full border border-white/15 bg-black shadow-2xl transition duration-200 ${
            open ? "scale-100 opacity-100" : "scale-75 opacity-0"
          }`}
        >
          <Image
            src={src}
            alt={alt}
            fill
            sizes="420px"
            className="object-cover"
            unoptimized
            priority
          />
        </div>
      </div>
    </>
  );
}
