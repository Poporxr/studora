import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";

export default function SSOCallbackPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-white text-sm font-medium text-slate-500">
      Finishing sign-in...
      <AuthenticateWithRedirectCallback />
    </main>
  );
}
