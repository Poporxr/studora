import { SettingsRow, SettingsScreen } from "../_components/settings-screen";
import { legalItems } from "../../_components/student-profile-page-data";
export default function HelpPage() {
  return <SettingsScreen title="Help"><h2 className="px-4 text-xs font-semibold uppercase tracking-widest text-[var(--student-text-muted)]">Support</h2><div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-[26px] border border-[var(--student-border)]"><SettingsRow href="/">Help center</SettingsRow><SettingsRow href="/contact">Contact support</SettingsRow></div><h2 className="px-4 pt-3 text-xs font-semibold uppercase tracking-widest text-[var(--student-text-muted)]">Legal</h2><div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-[26px] border border-[var(--student-border)]">{legalItems.map(item => <SettingsRow key={item.href} href={item.href} icon={<item.icon size={20} />}>{item.title}</SettingsRow>)}</div></SettingsScreen>;
}
