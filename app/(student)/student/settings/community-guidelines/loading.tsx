import { SettingsScreen } from "../_components/settings-screen";
import { LoadingBar } from "../_components/loading-parts";
export default function Loading() { return <SettingsScreen title="Community guidelines"><div role="status" aria-label="Loading community guidelines" className="space-y-6"><LoadingBar className="h-10 w-2/3" /><LoadingBar className="h-16 w-full" /><LoadingBar className="h-5 w-40" /><LoadingBar className="h-40 w-full" /><LoadingBar className="h-5 w-36" /><LoadingBar className="h-40 w-full" /></div></SettingsScreen>; }
