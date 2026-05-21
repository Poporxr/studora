"use client";

import { useClerk } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

function getRedirectUrl(reason?: string) {
  const params = new URLSearchParams();

  if (reason) {
    params.set("reason", reason);
  }

  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}

export function LogoutClient({ reason }: { reason?: string }) {
  const { signOut } = useClerk();

  useEffect(() => {
    const redirectUrl = getRedirectUrl(reason);

    signOut({ redirectUrl }).catch(() => {
      window.location.replace(redirectUrl);
    });
  }, [reason, signOut]);

  return (
    <main className="public-light flex min-h-dvh items-center justify-center bg-slate-50 px-4 text-slate-950">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
        Signing you out...
      </div>
    </main>
  );
}
