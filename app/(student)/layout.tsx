import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  isStudentOnboardingComplete,
  requireStudentUser,
} from "@/lib/auth/current-user";
import { StudentShellClient } from "./student-shell-client";

export default async function StudentLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const user = await requireStudentUser();

  if (!isStudentOnboardingComplete(user)) {
    redirect("/student/onboarding");
  }

  return <StudentShellClient>{children}</StudentShellClient>;
}
