import type { Metadata } from "next";
import { AuthPage } from "@/components/AuthPage";

export const metadata: Metadata = {
  title: "Log in | Studora",
  description: "Log in to your Studora student workspace.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ reason?: string | string[]; redirect_url?: string }>;
}) {
  const query = await searchParams;
  const reason = Array.isArray(query?.reason) ? query?.reason[0] : query?.reason;
  const initialNotice =
    reason === "account-conflict"
      ? "This email is already linked to another Studora account. Sign in with the original account or contact support."
      : reason === "account-suspended"
        ? "Your Studora account has been suspended. Check your email for the moderation reason and review the community guidelines."
        : reason === "account-deactivated"
          ? "Your Studora account has been deactivated. Check your email for the moderation reason and review the community guidelines."
      : undefined;

  return <AuthPage mode="login" initialNotice={initialNotice} returnTo={query?.redirect_url} />;
}
