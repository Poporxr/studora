import { SettingsScreen } from "../_components/settings-screen";
import type { Prisma } from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";

import { NotificationPreferencesForm } from "../../_components/student-settings-edit-forms";

export const revalidate = 0;

function getJsonObject(value: Prisma.JsonValue | null | undefined) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {} as Record<string, unknown>;
  }

  return value as Record<string, unknown>;
}

function getString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function getBoolean(value: unknown, fallback = true) {
  return typeof value === "boolean" ? value : fallback;
}

export default async function StudentSettingsPreferencesPage() {
  const user = await requireStudentUser();
  const metadata = getJsonObject(user.metadata);
  const notificationPreferences = getJsonObject(
    metadata.notificationPreferences as Prisma.JsonValue | null,
  );
  const themePreference = getString(metadata.themePreference);
  const feedPreference = getString(metadata.feedPreference);

  return (
    <SettingsScreen title="Preferences"><NotificationPreferencesForm
      initialValues={{
        accountSecurity: getBoolean(notificationPreferences.accountSecurity),
        emailDigest: getBoolean(notificationPreferences.emailDigest),
        feedPreference:
          feedPreference === "recent" || feedPreference === "department"
            ? feedPreference
            : "recommended",
        resourceUpdates: getBoolean(notificationPreferences.resourceUpdates),
        themePreference:
          themePreference === "light" || themePreference === "dark"
            ? themePreference
            : "system",
        toolReminders: getBoolean(notificationPreferences.toolReminders),
      }}
    /></SettingsScreen>
  );
}
