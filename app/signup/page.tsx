import type { Metadata } from "next";
import { AuthPage } from "@/components/AuthPage";

export const metadata: Metadata = {
  title: "Create account | Studora",
  description: "Create your Studora student workspace account.",
};

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
