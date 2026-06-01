"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

type AdminUsersSelectFilterOption = {
  href: string;
  key: string;
  label: string;
  selected: boolean;
  value: string;
};

type AdminUsersSelectFilterProps = {
  label: string;
  options: AdminUsersSelectFilterOption[];
};

export function AdminUsersSelectFilter({
  label,
  options,
}: AdminUsersSelectFilterProps) {
  const [open, setOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!filterRef.current) return;
      if (!filterRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <div className="relative" ref={filterRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25"
        aria-expanded={open}
      >
        <span className="max-w-[150px] truncate">{label}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 text-slate-500 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-[12px] border border-[#25314d] bg-[#0b1120] py-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
          {options.map((option) => (
            <Link
              key={option.key}
              href={option.href}
              onClick={() => setOpen(false)}
              className={`block px-3 py-2 text-[12px] transition ${
                option.selected
                  ? "bg-indigo-500/12 text-indigo-200"
                  : "text-slate-300 hover:bg-white/[0.04] hover:text-slate-100"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
