import { SettingsScreen } from "../_components/settings-screen";
import { clerkClient } from "@clerk/nextjs/server";
import { requireStudentUser } from "@/lib/auth/current-user";

import { AccountSecurityForm } from "../../_components/student-settings-edit-forms";

export const revalidate = 0;

export default async function StudentSettingsSecurityPage() {
  const user = await requireStudentUser();
  const client = await clerkClient();
  const clerkUser = await client.users.getUser(user.clerkId);
  const primaryPhone =
    clerkUser.phoneNumbers.find(
      (phoneNumber) => phoneNumber.id === clerkUser.primaryPhoneNumberId,
    ) ??
    clerkUser.phoneNumbers[0] ??
    null;

  return (
    <SettingsScreen title="Account and security"><AccountSecurityForm
      initialValues={{
        connectedProviders: clerkUser.externalAccounts.map(
          (account) => account.provider,
        ),
        confirmPassword: "",
        currentPassword: "",
        email: user.email,
        emailVerified: user.emailVerified,
        lastSignInAt: user.lastSignInAt?.toISOString() ?? null,
        newPassword: "",
        passwordEnabled: clerkUser.passwordEnabled,
        phone: user.phone ?? primaryPhone?.phoneNumber ?? "",
        phoneVerified: primaryPhone?.verification?.status === "verified",
      }}
    /></SettingsScreen>
  );
}
