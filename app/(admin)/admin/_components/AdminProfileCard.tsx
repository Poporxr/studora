"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";

export type AdminSession = {
  name: string;
  email: string;
  role: string;
};

type AdminProfileCardProps = {
  user: AdminSession;
  onClose?: () => void;
};

export function getAdminInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function AdminAvatar({ user }: { user: AdminSession }) {
  return (
    <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-[rgba(99,102,241,0.2)] bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-bold tracking-wide text-white shadow-[0_4px_14px_rgba(79,70,229,0.18)]">
      {getAdminInitials(user.name)}
    </span>
  );
}

export function AdminProfileCard({ user, onClose }: AdminProfileCardProps) {
  const { signOut } = useClerk();
  const { showToast } = useToast();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);

    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      setIsSigningOut(false);
      showToast({
        title: "Could not sign out",
        description: "Please check your connection and try again.",
        variant: "error",
      });
    }
  };

  return (
    <div className="w-[280px] rounded-[16px] border border-[#25314d] bg-[#0b1120] p-3 shadow-[0_24px_60px_rgba(0,0,0,0.36)]">
      <div className="rounded-[13px] border border-[#1a2640] bg-[#10172a] p-3">
        <div className="flex items-center gap-3">
          <AdminAvatar user={user} />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-100">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium capitalize text-indigo-200">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
          {user.role}
        </div>
      </div>

      <div className="mt-2 space-y-1">
        <Link
          href="/admin/users/usr-200"
          onClick={onClose}
          className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
        >
          <UserRound className="h-4 w-4 text-slate-500" strokeWidth={2} />
          View profile
        </Link>
        <Link
          href="/admin/settings"
          onClick={onClose}
          className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-[12px] text-slate-300 transition hover:bg-white/[0.04] hover:text-slate-100"
        >
          <Settings className="h-4 w-4 text-slate-500" strokeWidth={2} />
          Account settings
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          aria-busy={isSigningOut}
          className="flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-75"
        >
          {isSigningOut ? (
            <Spinner className="h-4 w-4 text-rose-300" />
          ) : (
            <LogOut className="h-4 w-4" strokeWidth={2} />
          )}
          {isSigningOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );
}
