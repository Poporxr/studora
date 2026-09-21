import { SettingsScreen } from "../_components/settings-screen";
import { LoadingBar, LoadingCard } from "../_components/loading-parts";
export default function Loading() { return <SettingsScreen title="Privacy"><div role="status" aria-label="Loading privacy" className="space-y-4"><LoadingBar className="h-3 w-20" /><LoadingCard><div className="flex items-center justify-between"><LoadingBar className="h-12 w-3/4" /><LoadingBar className="h-7 w-12 !rounded-full" /></div></LoadingCard></div></SettingsScreen>; }
