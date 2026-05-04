import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { UserRole } from "@/app/generated/prisma/client";
import {
  isStudentOnboardingComplete,
  requireCurrentUser,
} from "@/lib/auth/current-user";

export default async function OnboardingLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const user = await requireCurrentUser();

  if (user.role === UserRole.ADMIN) {
    redirect("/admin/dashboard");
  }

  if (isStudentOnboardingComplete(user)) {
    redirect("/student/dashboard");
  }

  return children;
}
