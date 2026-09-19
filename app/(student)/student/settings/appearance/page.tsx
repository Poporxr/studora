"use client";
import { useSyncExternalStore } from "react";
import { Check, Moon, Smartphone, Sun } from "lucide-react";
import { subscribeToThemeChanges, themeChangeEvent } from "../../_components/theme-toggle";
import { SettingsScreen } from "../_components/settings-screen";
const options = [{ value: "system", label: "System", description: "Match your device setting", icon: Smartphone }, { value: "dark", label: "Dark", description: "Use Studora's dark interface", icon: Moon }, { value: "light", label: "Light", description: "Use Studora's light interface", icon: Sun }];
export default function AppearancePage() {
  const mode = useSyncExternalStore(subscribeToThemeChanges, () => localStorage.getItem("studora-theme") ?? "dark", () => "dark");
  return <SettingsScreen title="Appearance"><h2 className="px-4 text-xs font-semibold uppercase tracking-widest text-[var(--student-text-muted)]">Theme</h2><div className="divide-y divide-[var(--student-border)] overflow-hidden rounded-[26px] border border-[var(--student-border)] bg-[var(--student-surface)]">{options.map(({ value, label, description, icon: Icon }) => <button key={value} aria-pressed={mode === value} onClick={() => { localStorage.setItem("studora-theme", value); window.dispatchEvent(new Event(themeChangeEvent)); }} className="flex min-h-[72px] w-full items-center gap-4 px-5 py-4 text-left"><Icon size={22} className="shrink-0" /><span className="min-w-0 flex-1"><strong className="block text-base font-extrabold">{label}</strong><span className="mt-1 block text-[13px] text-[var(--student-text-muted)]">{description}</span></span>{mode === value && <Check size={21} className="text-[var(--student-accent)]" />}</button>)}</div></SettingsScreen>;
}
