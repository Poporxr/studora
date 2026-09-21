import { SettingsScreen } from "../_components/settings-screen";
import { LoadingBar, LoadingCard } from "../_components/loading-parts";
export default function Loading() { return <SettingsScreen title="Storage and data"><div role="status" aria-label="Loading storage and data" className="space-y-4"><LoadingBar className="h-3 w-24" /><LoadingCard><LoadingBar className="h-20 w-full" /></LoadingCard><LoadingCard><LoadingBar className="h-20 w-full" /></LoadingCard><LoadingCard><LoadingBar className="h-20 w-full" /></LoadingCard></div></SettingsScreen>; }
