"use client";
import { SettingsScreen, settingsButton } from "./_components/settings-screen";
export default function SettingsError({ reset }: { reset: () => void }) {
  return <SettingsScreen title="Settings"><div className="space-y-4 py-12 text-center"><h2 className="text-lg font-semibold">Couldn't load this page</h2><p className="text-sm text-[var(--student-text-muted)]">Check your connection and try again.</p><button className={settingsButton} onClick={reset}>Try again</button></div></SettingsScreen>;
}
