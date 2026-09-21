import { SettingsScreen } from "../_components/settings-screen";
import { LoadingBar, LoadingCard } from "../_components/loading-parts";
export default function Loading() { return <SettingsScreen title="Preferences"><div role="status" aria-label="Loading preferences" className="space-y-4"><LoadingCard><LoadingBar className="h-14 w-full" /><LoadingBar className="h-14 w-full" /><LoadingBar className="h-14 w-full" /><LoadingBar className="h-14 w-full" /><LoadingBar className="h-14 w-full" /><LoadingBar className="h-14 w-full" /></LoadingCard></div></SettingsScreen>; }
