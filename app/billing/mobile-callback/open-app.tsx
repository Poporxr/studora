"use client";
import { useEffect } from "react";
export function OpenBillingApp({ href }: { href: string }) {
  useEffect(() => { window.location.assign(href); }, [href]);
  return <a className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-[#0F1419] px-7 text-[14px] font-bold text-white" href={href}>Open Studora</a>;
}
