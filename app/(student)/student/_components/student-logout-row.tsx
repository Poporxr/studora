"use client";

import { useClerk } from "@clerk/nextjs";
import { ChevronRight, LogOut } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Spinner } from "@/components/ui/spinner";

export function StudentLogoutRow() {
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
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isSigningOut}
      aria-busy={isSigningOut}
      className="group flex w-full items-center gap-3 px-4 py-4 text-left transition first:rounded-t-[22px] last:rounded-b-[22px] hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-75 dark:hover:bg-red-500/12"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-red-500/10 text-red-600 ring-1 ring-red-500/15">
        {isSigningOut ? (
          <Spinner className="h-[18px] w-[18px]" />
        ) : (
          <LogOut className="h-[18px] w-[18px]" strokeWidth={2} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-semibold tracking-tight text-red-600">
          {isSigningOut ? "Signing out..." : "Log Out"}
        </h3>
        <p className="mt-0.5 text-[13px] leading-5 text-[var(--student-text-muted)]">
          {isSigningOut ? "Ending your current session" : "Sign out from your account"}
        </p>
      </div>

      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-red-500/12 group-hover:text-red-500 dark:group-hover:bg-red-500/14 dark:group-hover:text-red-400">
        {isSigningOut ? (
          <Spinner className="h-4 w-4 text-red-500" />
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
      </div>
    </button>
  );
}
