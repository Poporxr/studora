import type { Metadata } from "next";
import { AuthPage } from "@/components/AuthPage";

export const metadata: Metadata = {
  title: "Create account | Studora",
  description: "Create your Studora student workspace account.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ redirect_url?: string }> }) {
  return <AuthPage mode="signup" returnTo={(await searchParams).redirect_url} />;
}
