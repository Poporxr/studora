import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  isStudentOnboardingComplete,
  requireStudentUser,
} from "@/lib/auth/current-user";
import ConvexClientProvider from "@/components/ConvexClientProvider";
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

  const session = {
    id: user.id,
    name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    email: user.email,
    imageUrl: user.imageUrl,
    role: "Student",
  };

  return (
    <ConvexClientProvider>
      <StudentShellClient user={session}>{children}</StudentShellClient>
    </ConvexClientProvider>
  );
}
