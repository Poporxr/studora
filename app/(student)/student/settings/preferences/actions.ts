"use server";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toInputJson } from "@/lib/auth/sync-clerk-user";
export async function savePreference(key: string, value: boolean) {
  const user = await requireStudentUser();
  if (typeof value !== "boolean" || !["publicProfile", "resourceUpdates", "toolReminders", "accountSecurity", "emailDigest"].includes(key)) return { error: "Invalid preference." };
  try {
    if (key === "publicProfile") {
      await prisma.studentProfile.update({ where: { userId: user.id }, data: { publicProfile: value } });
    } else {
      const metadata = user.metadata && typeof user.metadata === "object" && !Array.isArray(user.metadata) ? user.metadata : {};
      const current = metadata.notificationPreferences;
      const notifications = current && typeof current === "object" && !Array.isArray(current) ? current : {};
      await prisma.user.update({ where: { id: user.id }, data: { metadata: toInputJson({ ...metadata, notificationPreferences: { ...notifications, [key]: value } }) } });
    }
    revalidatePath("/student", "layout");
    return { error: null };
  } catch { return { error: "Couldn't save this preference. Please try again." }; }
}
