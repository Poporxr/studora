import { requireStudentUser } from "@/lib/auth/current-user";
import { SettingsScreen } from "../_components/settings-screen";
import { PreferenceToggle } from "../_components/preference-toggle";
export default async function PrivacyPage() {
 const user = await requireStudentUser();
 return <SettingsScreen title="Privacy"><h2 className="px-4 text-xs font-semibold uppercase tracking-widest text-[var(--student-text-muted)]">Visibility</h2><div className="overflow-hidden rounded-[26px] border border-[var(--student-border)]"><PreferenceToggle preference="publicProfile" initial={user.studentProfile?.publicProfile ?? false} label="Public profile" description="Allow classmates to view your uploads and badges" /></div></SettingsScreen>;
}
