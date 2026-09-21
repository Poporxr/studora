import { SettingsScreen } from "../_components/settings-screen";
import { LoadingBar, LoadingCard } from "../_components/loading-parts";
export default function Loading() { return <SettingsScreen title="Appearance"><div role="status" aria-label="Loading appearance" className="space-y-4"><LoadingBar className="h-3 w-24" /><LoadingCard><LoadingBar className="h-18 w-full" /></LoadingCard><LoadingCard><LoadingBar className="h-18 w-full" /></LoadingCard><LoadingCard><LoadingBar className="h-18 w-full" /></LoadingCard></div></SettingsScreen>; }
