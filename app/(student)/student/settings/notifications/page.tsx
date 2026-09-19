import { requireStudentUser } from "@/lib/auth/current-user";
import { SettingsScreen } from "../_components/settings-screen";
import { PreferenceToggle } from "../_components/preference-toggle";
export default async function NotificationsPage() {
 const user = await requireStudentUser();
 const metadata = user.metadata && typeof user.metadata === "object" && !Array.isArray(user.metadata) ? user.metadata : {};
 const raw = metadata.notificationPreferences;
 const preferences = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
 const rows = [{ key: "resourceUpdates", label: "Resource updates", description: "Updates about study resources" }, { key: "toolReminders", label: "Tool reminders", description: "Reminders about your study tools" }, { key: "accountSecurity", label: "Account security", description: "Account and security notifications" }, { key: "emailDigest", label: "Email digest", description: "Your email summary preference" }];
 return <SettingsScreen title="Notifications"><h2 className="px-4 text-xs font-semibold uppercase tracking-widest text-[var(--student-text-muted)]">Preferences</h2><div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-[26px] border border-[var(--student-border)]">{rows.map(row => <PreferenceToggle key={row.key} preference={row.key} initial={typeof preferences[row.key] === "boolean" ? preferences[row.key] as boolean : true} label={row.label} description={row.description} />)}</div><p className="px-4 text-[13px] text-[var(--student-text-muted)]">Manage device push permissions in the Studora mobile app.</p></SettingsScreen>;
}
