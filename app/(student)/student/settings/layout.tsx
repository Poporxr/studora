"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

const titles: Record<string, string> = {
  university: "University", institution: "Choose university", department: "Choose department", level: "Choose level",
  subscription: "Your plan", billing: "Billing", payment: "Payment overview", appearance: "Appearance",
  privacy: "Privacy", security: "Account & security", notifications: "Notifications", preferences: "Preferences",
  chats: "Chats", storage: "Storage and data", help: "Help", statistics: "Study statistics",
  "privacy-policy": "Privacy policy", terms: "Terms of service", cookies: "Cookie policy",
  "community-guidelines": "Community guidelines", downloads: "Downloads", saved: "Saved",
};

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const segment = pathname.split("/").filter(Boolean).at(-1) ?? "settings";
  const title = titles[segment] ?? "Settings";
  const back = pathname === "/student/settings" ? "/student/home"
    : pathname.startsWith("/student/settings/university/") ? "/student/settings/university"
    : segment === "payment" ? "/student/settings/billing" : "/student/settings";
  return <div className="relative flex h-full min-h-0 flex-col bg-[var(--student-app-bg)]">
    <header className="z-20 flex min-h-14 shrink-0 items-center gap-2 border-b border-[var(--student-border)] bg-[var(--student-surface)] pl-[max(8px,env(safe-area-inset-left))] pr-16 pt-[env(safe-area-inset-top)]">
      <Link href={back} aria-label={`Back to ${back === "/student/home" ? "feed" : back.endsWith("university") ? "university" : back.endsWith("billing") ? "billing" : "settings"}`} className="flex h-14 w-11 shrink-0 items-center justify-center"><ArrowLeft size={22} /></Link>
      <h1 className="truncate text-[20px] font-bold">{title}</h1>
    </header>
    <div key={pathname} className="min-h-0 flex-1 overflow-y-auto">{children}</div>
  </div>;
}
