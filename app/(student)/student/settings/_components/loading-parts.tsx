export function LoadingBar({ className = "" }: { className?: string }) {
 return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-[var(--student-surface-alt)] ${className}`} />;
}
export function LoadingCard({ children }: { children: React.ReactNode }) {
 return <div aria-hidden="true" className="space-y-3 rounded-2xl border border-[var(--student-border)] p-4">{children}</div>;
}
