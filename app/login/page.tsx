import type { Metadata } from "next";
import { AuthPage } from "@/components/AuthPage";

export const metadata: Metadata = {
  title: "Log in | Studora",
  description: "Log in to your Studora student workspace.",
};

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
